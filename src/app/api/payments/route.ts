import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, ceremonyBookings, payments, notifications } from "@/db/schema";
import { guard, readJson, requireUser, ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  orderId: z.string().optional(),
  bookingId: z.string().optional(),
  reference: z.string().optional(),
});

/**
 * Digital payment flow (telebirr / CBE Birr sandbox).
 * initiate -> generates a merchant reference + confirmation code
 * confirm  -> verifies the reference and marks the payment as paid.
 * Real merchant credentials can be swapped in here later without
 * changing the checkout UI.
 */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const action = new URL(req.url).searchParams.get("action");
    const data = await readJson(req, schema);
    if (!data.orderId && !data.bookingId)
      throw new ApiError(400, "Missing payment target.");

    let amount = 0;
    let method = "";
    let paymentStatus = "";
    let label = "";
    if (data.orderId) {
      const [o] = await db.select().from(orders).where(eq(orders.id, data.orderId)).limit(1);
      if (!o || o.userId !== user.id) throw new ApiError(404, "Order not found.");
      amount = o.total; method = o.paymentMethod; paymentStatus = o.paymentStatus; label = o.ref;
    } else {
      const [b] = await db
        .select()
        .from(ceremonyBookings)
        .where(eq(ceremonyBookings.id, data.bookingId!))
        .limit(1);
      if (!b || b.userId !== user.id) throw new ApiError(404, "Booking not found.");
      amount = b.totalPrice; method = b.paymentMethod; paymentStatus = b.paymentStatus; label = b.ref;
    }
    if (method === "cod")
      throw new ApiError(400, "Cash orders are paid on delivery — no online payment needed.");
    if (paymentStatus === "paid") throw new ApiError(400, "This has already been paid.");
    if (paymentStatus === "refunded") throw new ApiError(400, "This payment was refunded.");

    const [pay] = await db
      .select()
      .from(payments)
      .where(data.orderId ? eq(payments.orderId, data.orderId) : eq(payments.bookingId, data.bookingId!))
      .limit(1);
    if (!pay) throw new ApiError(404, "Payment record not found.");

    if (action === "initiate") {
      const reference = `TB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const demoCode = String(Math.floor(100000 + Math.random() * 900000));
      await db.update(payments).set({ reference }).where(eq(payments.id, pay.id));
      return { reference, demoCode, amount, method, label };
    }

    if (action === "confirm") {
      if (!data.reference || data.reference !== pay.reference)
        throw new ApiError(400, "Payment reference mismatch. Please request a new code.");
      await db.update(payments).set({ status: "paid" }).where(eq(payments.id, pay.id));
      if (data.orderId) {
        await db
          .update(orders)
          .set({ paymentStatus: "paid", updatedAt: new Date() })
          .where(eq(orders.id, data.orderId));
      } else {
        await db
          .update(ceremonyBookings)
          .set({ paymentStatus: "paid", updatedAt: new Date() })
          .where(eq(ceremonyBookings.id, data.bookingId!));
      }
      await db.insert(notifications).values({
        userId: user.id,
        title: "Payment received",
        message: `${method === "telebirr" ? "telebirr" : method} payment of Br ${amount.toLocaleString()} for ${label} confirmed. Ref ${pay.reference}.`,
        type: "order",
      });
      return { ok: true, reference: pay.reference };
    }

    throw new ApiError(400, "Unknown action.");
  });
}