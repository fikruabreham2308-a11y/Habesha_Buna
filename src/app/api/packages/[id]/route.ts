import { and, desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { ceremonyPackages, reviews } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, updateRow } from "@/lib/api";
import { packageSchema } from "@/lib/catalog";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const [row] = await db
      .select()
      .from(ceremonyPackages)
      .where(or(eq(ceremonyPackages.id, id), eq(ceremonyPackages.slug, id)))
      .limit(1);
    if (!row) throw new ApiError(404, "Package not found.");
    const revs = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.packageId, row.id), eq(reviews.approved, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(50);
    return { ...row, reviews: revs };
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, packageSchema.partial());
    const row = await updateRow(ceremonyPackages, eq(ceremonyPackages.id, id), data);
    if (!row) throw new ApiError(404, "Package not found.");
    return row;
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    await requireAdmin();
    await db.delete(ceremonyPackages).where(eq(ceremonyPackages.id, id));
    return { ok: true };
  });
}