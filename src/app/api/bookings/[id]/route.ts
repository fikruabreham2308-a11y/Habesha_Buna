import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ceremonyBookings, payments, notifications } from "@/db/schema";
import { guard, readJson, requireUser, ApiError, updateRow } from "@/lib/api";
import { BOOKING_STATUSES } from "@/lib/format";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const user = await requireUser();
    const [b] = await db
      .select()
      .from(ceremonyBookings)
      .where(eq(ceremonyBookings.id, id))
      .limit(1);
    if (!b || (b.userId !== user.id && user.role !== "admin"))
      throw new ApiError(404, "Booking not found.");
    const pays = await db.select().from(payments).where(eq(payments.bookingId, id));
    return { ...b, payments: pays };
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const user = await requireUser();
    const [b] = await db
      .select()
      .from(ceremonyBookings)
      .where(eq(ceremonyBookings.id, id))
      .limit(1);
    if (!b || (b.userId !== user.id && user.role !== "admin"))
      throw new ApiError(404, "Booking not found.");
    const data = await readJson(
      req,
      z.object({
        action: z.string().optional(),
        status: z.string().optional(),
        attendant: z.string().optional(),
        paymentStatus: z.string().optional(),
      }),
    );

    if (data.action === "cancel") {
      if (!["pending", "confirmed"].includes(b.status))
        throw new ApiError(400, "This booking can no longer be cancelled online. Please contact support.");
      const hours = await getSetting<number>("cancellationHours", 48);
      const eventAt = new Date(`${b.eventDate}T${b.eventTime}:00`);
      if (user.role !== "admin" && eventAt.getTime() - Date.now() < hours * 3600_000)
        throw new ApiError(400, `Bookings can only be cancelled at least ${hours} hours before the event.`);
      const refunded = b.paymentStatus === "paid";
      await db
        .update(ceremonyBookings)
        .set({
          status: "cancelled",
          paymentStatus: refunded ? "refunded" : b.paymentStatus,
          updatedAt: new Date(),
        })
        .where(eq(ceremonyBookings.id, id));
      if (refunded)
        await db.update(payments).set({ status: "refunded" }).where(eq(payments.bookingId, id));
      await db.insert(notifications).values({
        userId: b.userId, title: `Booking ${b.ref} cancelled`,
        message: refunded ? "Your payment will be refunded." : "Your ceremony booking has been cancelled.",
        type: "booking",
      });
      return { ok: true };
    }

    if (user.role !== "admin") throw new ApiError(403, "Administrator access required.");
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.status) {
      if (!BOOKING_STATUSES[data.status]) throw new ApiError(400, "Invalid status.");
      updates.status = data.status;
      if (data.status === "completed") updates.paymentStatus = "paid";
    }
    if (data.attendant !== undefined) updates.attendant = data.attendant;
    if (data.paymentStatus) {
      if (!["pending", "paid", "refunded"].includes(data.paymentStatus))
        throw new ApiError(400, "Invalid payment status.");
      updates.paymentStatus = data.paymentStatus;
      await db.update(payments).set({ status: data.paymentStatus }).where(eq(payments.bookingId, id));
    }
    const row = await updateRow(ceremonyBookings, eq(ceremonyBookings.id, id), updates);
    if (!row) throw new ApiError(404, "Booking not found.");
    if (row.paymentStatus === "paid")
      await db.update(payments).set({ status: "paid" }).where(eq(payments.bookingId, id));
    if (data.status && data.status !== b.status) {
      await db.insert(notifications).values({
        userId: b.userId, title: `Booking ${b.ref} update`,
        message: `Your ceremony booking is now: ${BOOKING_STATUSES[row.status].label}.`,
        type: "booking",
      });
    }
    return row;
  });
}