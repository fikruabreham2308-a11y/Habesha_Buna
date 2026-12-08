import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  orders, orderItems, products, payments, deliveries, inventoryLogs, notifications,
} from "@/db/schema";
import { guard, readJson, requireUser, ApiError, updateRow } from "@/lib/api";
import { ORDER_STATUSES } from "@/lib/format";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const user = await requireUser();
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order || (order.userId !== user.id && user.role !== "admin"))
      throw new ApiError(404, "Order not found.");
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
    const [delivery] = await db.select().from(deliveries).where(eq(deliveries.orderId, id)).limit(1);
    const pays = await db.select().from(payments).where(eq(payments.orderId, id));
    return { ...order, items, delivery, payments: pays };
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const user = await requireUser();
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order || (order.userId !== user.id && user.role !== "admin"))
      throw new ApiError(404, "Order not found.");
    const data = await readJson(
      req,
      z.object({
        action: z.string().optional(),
        status: z.string().optional(),
        paymentStatus: z.string().optional(),
        courier: z.string().optional(),
      }),
    );

    if (data.action === "cancel") {
      const cancellable =
        user.role === "admin"
          ? !["delivered", "cancelled"].includes(order.status)
          : ["pending", "confirmed"].includes(order.status);
      if (!cancellable)
        throw new ApiError(400, "This order can no longer be cancelled. Please contact support.");
      await db.transaction(async (tx) => {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
        for (const it of items) {
          if (it.productId) {
            await tx
              .update(products)
              .set({ stock: sql`${products.stock} + ${it.quantity}` })
              .where(eq(products.id, it.productId));
            await tx.insert(inventoryLogs).values({
              productId: it.productId, change: it.quantity, reason: `Cancelled ${order.ref}`,
            });
          }
        }
        const refunded = order.paymentStatus === "paid";
        await tx
          .update(orders)
          .set({
            status: "cancelled",
            paymentStatus: refunded ? "refunded" : order.paymentStatus,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id));
        await tx.update(deliveries).set({ status: "cancelled", updatedAt: new Date() }).where(eq(deliveries.orderId, id));
        if (refunded)
          await tx.update(payments).set({ status: "refunded" }).where(eq(payments.orderId, id));
        await tx.insert(notifications).values({
          userId: order.userId, title: `Order ${order.ref} cancelled`,
          message: refunded ? "Your payment will be refunded." : "Your order has been cancelled.",
          type: "order",
        });
      });
      return { ok: true };
    }

    if (user.role !== "admin") throw new ApiError(403, "Administrator access required.");
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.status) {
      if (!ORDER_STATUSES[data.status]) throw new ApiError(400, "Invalid status.");
      updates.status = data.status;
      if (data.status === "delivered") updates.paymentStatus = "paid";
    }
    if (data.paymentStatus) {
      if (!["pending", "paid", "refunded"].includes(data.paymentStatus))
        throw new ApiError(400, "Invalid payment status.");
      updates.paymentStatus = data.paymentStatus;
      await db.update(payments).set({ status: data.paymentStatus }).where(eq(payments.orderId, id));
    }
    if (data.courier !== undefined) updates.courier = data.courier;
    const row = await updateRow(orders, eq(orders.id, id), updates);
    if (!row) throw new ApiError(404, "Order not found.");
    await db
      .update(deliveries)
      .set({
        status: row.status,
        courier: row.courier,
        updatedAt: new Date(),
      })
      .where(eq(deliveries.orderId, id));
    if (data.status && data.status !== order.status) {
      await db.insert(notifications).values({
        userId: order.userId,
        title: `Order ${order.ref} update`,
        message: `Your order is now: ${ORDER_STATUSES[row.status].label}.`,
        type: "order",
      });
    }
    return row;
  });
}