import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { promotions } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, insertRow, updateRow } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  code: z.string().trim().min(3, "Code must be at least 3 characters.").transform((s) => s.toUpperCase()),
  type: z.enum(["percent", "fixed"]),
  value: z.number().int().min(1),
  minOrder: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

export async function GET() {
  return guard(async () => {
    await requireAdmin();
    return db.select().from(promotions).orderBy(desc(promotions.createdAt));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const sp = new URL(req.url).searchParams;
    if (sp.get("action") === "validate") {
      const { code, subtotal } = await readJson(
        req,
        z.object({ code: z.string().trim().min(1), subtotal: z.number().min(0) }),
      );
      const [promo] = await db
        .select()
        .from(promotions)
        .where(eq(promotions.code, code.toUpperCase()))
        .limit(1);
      if (!promo || !promo.active || (promo.expiresAt && promo.expiresAt < new Date()))
        throw new ApiError(400, "This promo code is not valid.");
      if (subtotal < promo.minOrder)
        throw new ApiError(400, `Requires a minimum order of Br ${promo.minOrder}.`);
      const discount =
        promo.type === "percent"
          ? Math.round((subtotal * promo.value) / 100)
          : Math.min(promo.value, subtotal);
      return { code: promo.code, discount, type: promo.type, value: promo.value };
    }
    await requireAdmin();
    const data = await readJson(req, schema);
    const dupe = await db
      .select({ id: promotions.id })
      .from(promotions)
      .where(eq(promotions.code, data.code))
      .limit(1);
    if (dupe.length) throw new ApiError(409, "A promotion with this code already exists.");
    return insertRow(promotions, data);
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing promotion id.");
    const data = await readJson(req, schema.partial());
    const row = await updateRow(promotions, eq(promotions.id, id), data);
    if (!row) throw new ApiError(404, "Promotion not found.");
    return row;
  });
}

export async function DELETE(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing promotion id.");
    await db.delete(promotions).where(eq(promotions.id, id));
    return { ok: true };
  });
}