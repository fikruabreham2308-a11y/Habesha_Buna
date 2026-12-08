import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, orders, ceremonyBookings, users } from "@/db/schema";
import { guard, requireAdmin } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    await requireAdmin();
    const rows = await db
      .select({
        p: payments,
        orderRef: orders.ref,
        orderStatus: orders.status,
        bookingRef: ceremonyBookings.ref,
        bookingStatus: ceremonyBookings.status,
        customer: users.name,
      })
      .from(payments)
      .leftJoin(orders, eq(payments.orderId, orders.id))
      .leftJoin(ceremonyBookings, eq(payments.bookingId, ceremonyBookings.id))
      .leftJoin(users, eq(payments.userId, users.id))
      .orderBy(desc(payments.createdAt))
      .limit(400);
    return rows.map((r) => ({
      ...r.p,
      kind: r.p.orderId ? "order" : "booking",
      ref: r.orderRef ?? r.bookingRef ?? "—",
      customer: r.customer ?? "—",
      parentStatus: r.orderStatus ?? r.bookingStatus ?? "",
    }));
  });
}