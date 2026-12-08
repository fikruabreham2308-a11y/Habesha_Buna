import { z } from "zod";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, updateRow } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    await requireAdmin();
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        active: users.active,
        createdAt: users.createdAt,
        orderCount: sql<number>`(SELECT count(*) FROM orders o WHERE o.user_id = ${users.id} AND o.status != 'cancelled')`,
        bookingCount: sql<number>`(SELECT count(*) FROM ceremony_bookings b WHERE b.user_id = ${users.id} AND b.status != 'cancelled')`,
        spent: sql<number>`coalesce((SELECT sum(total) FROM orders o WHERE o.user_id = ${users.id} AND o.status != 'cancelled'), 0) + coalesce((SELECT sum(total_price) FROM ceremony_bookings b WHERE b.user_id = ${users.id} AND b.status != 'cancelled'), 0)`,
      })
      .from(users)
      .where(eq(users.role, "customer"))
      .orderBy(desc(users.createdAt))
      .limit(300);
    return rows.map((r) => ({
      ...r,
      orderCount: Number(r.orderCount),
      bookingCount: Number(r.bookingCount),
      spent: Number(r.spent),
    }));
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing customer id.");
    if (id === admin.id) throw new ApiError(400, "You cannot modify your own account here.");
    const data = await readJson(req, z.object({ active: z.boolean() }));
    const row = await updateRow(users, eq(users.id, id), { active: data.active });
    if (!row) throw new ApiError(404, "Customer not found.");
    return { id: row.id, active: row.active };
  });
}