import { z } from "zod";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  orders, orderItems, products, payments, deliveries, inventoryLogs,
  users, promotions, addresses, notifications,
} from "@/db/schema";
import type { DeliveryArea, PaymentMethodSetting } from "@/db/schema";
import { guard, readJson, requireUser, ApiError, makeRef, insertRow } from "@/lib/api";
import { getSetting, DEFAULT_AREAS, DEFAULT_METHODS } from "@/lib/settings";

export const dynamic = "force-dynamic";

const variationSchema = z.object({
  weight: z.string().optional(),
  roast: z.string().optional(),
  grind: z.string().optional(),
  size: z.string().optional(),
});

const createSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        qty: z.number().int().min(1).max(99),
        variation: variationSchema.default({}),
      }),
    )
    .min(1, "Your cart is empty."),
  customerName: z.string().trim().min(2, "Please enter the recipient name."),
  phone: z.string().trim().min(9, "Please enter a valid phone number."),
  area: z.string().min(1, "Please choose a delivery area."),
  addressDetails: z.string().trim().min(3, "Please enter delivery address details."),
  notes: z.string().max(1000).default(""),
  paymentMethod: z.string().default("cod"),
  promoCode: z.string().trim().default(""),
  saveAddress: z.boolean().default(false),
});

export async function GET(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const mine = new URL(req.url).searchParams.get("mine") === "1";
    const rows = await db
      .select({ o: orders, email: users.email })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .where(user.role === "admin" && !mine ? undefined : eq(orders.userId, user.id))
      .orderBy(desc(orders.createdAt))
      .limit(300);
    const ids = rows.map((r) => r.o.id);
    const items = ids.length
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
      : [];
    return rows.map((r) => ({
      ...r.o,
      email: r.email,
      items: items.filter((i) => i.orderId === r.o.id),
    }));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const data = await readJson(req, createSchema);

    const prodIds = [...new Set(data.items.map((i) => i.productId))];
    const prods = await db.select().from(products).where(inArray(products.id, prodIds));
    const prodMap = new Map(prods.map((p) => [p.id, p]));

    let subtotal = 0;
    const lineItems = data.items.map((i) => {
      const p = prodMap.get(i.productId);
      if (!p || !p.active) throw new ApiError(400, "A product in your cart is no longer available.");
      if (i.qty > p.stock)
        throw new ApiError(400, `Only ${p.stock} of "${p.name}" left in stock.`);
      const w = i.variation.weight
        ? p.options.weights.find((x) => x.label === i.variation.weight)
        : undefined;
      const unitPrice = w ? w.price : p.price;
      subtotal += unitPrice * i.qty;
      return {
        productId: p.id, name: p.name, image: p.image,
        unitPrice, quantity: i.qty, variation: i.variation,
      };
    });

    const areas = await getSetting<DeliveryArea[]>("deliveryAreas", DEFAULT_AREAS);
    const areaRow = areas.find((a) => a.name === data.area);
    if (!areaRow) throw new ApiError(400, "Please choose a valid delivery area.");
    const threshold = await getSetting<number>("freeDeliveryThreshold", 3000);
    let deliveryFee = areaRow.fee;
    if (subtotal >= threshold) deliveryFee = 0;

    let discount = 0;
    let promoCode = "";
    if (data.promoCode) {
      const [promo] = await db
        .select()
        .from(promotions)
        .where(eq(promotions.code, data.promoCode.toUpperCase()))
        .limit(1);
      if (!promo || !promo.active || (promo.expiresAt && promo.expiresAt < new Date()))
        throw new ApiError(400, "This promo code is not valid.");
      if (subtotal < promo.minOrder)
        throw new ApiError(400, `This code requires a minimum order of Br ${promo.minOrder}.`);
      discount =
        promo.type === "percent"
          ? Math.round((subtotal * promo.value) / 100)
          : Math.min(promo.value, subtotal);
      promoCode = promo.code;
    }

    const methods = await getSetting<PaymentMethodSetting[]>("paymentMethods", DEFAULT_METHODS);
    const method = methods.find((m) => m.id === data.paymentMethod && m.enabled);
    if (!method) throw new ApiError(400, "Please choose an available payment method.");

    const total = Math.max(0, subtotal + deliveryFee - discount);
    const ref = makeRef("HB");

    const result = await db.transaction(async (tx) => {
      const order = await insertRow(orders, {
        ref, userId: user.id, customerName: data.customerName, phone: data.phone,
        area: data.area, addressDetails: data.addressDetails, notes: data.notes,
        subtotal, deliveryFee, discount, promoCode, total,
        paymentMethod: method.id,
      }, tx);
      for (const li of lineItems) {
        await tx.insert(orderItems).values({ ...li, orderId: order.id });
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${li.quantity}` })
          .where(eq(products.id, li.productId));
        await tx.insert(inventoryLogs).values({
          productId: li.productId, change: -li.quantity, reason: `Order ${ref}`,
        });
      }
      await tx.insert(payments).values({
        orderId: order.id, userId: user.id, amount: total, method: method.id,
      });
      await tx.insert(deliveries).values({
        orderId: order.id, area: data.area, fee: deliveryFee,
        address: `${data.addressDetails}, ${data.area}`, phone: data.phone,
      });
      if (data.saveAddress) {
        await tx.insert(addresses).values({
          userId: user.id, label: "Delivery", recipient: data.customerName,
          phone: data.phone, area: data.area, details: data.addressDetails,
        });
      }
      await tx.insert(notifications).values({
        userId: user.id, title: `Order ${ref} received`,
        message: `Thank you! Your order of Br ${total.toLocaleString()} is pending confirmation.`,
        type: "order",
      });
      const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
      if (admins.length)
        await tx.insert(notifications).values(
          admins.map((a) => ({
            userId: a.id, title: "New coffee order",
            message: `${user.name} placed order ${ref} (Br ${total.toLocaleString()}).`,
            type: "order",
          })),
        );
      return order;
    });

    return { id: result.id, ref: result.ref, total };
  });
}