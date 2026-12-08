import { and, eq, desc, or } from "drizzle-orm";
import { db } from "@/db";
import { products, productCategories, reviews, inventoryLogs } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, updateRow } from "@/lib/api";
import { productSchema } from "@/lib/catalog";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    const [row] = await db
      .select({ p: products, category: productCategories.name, categorySlug: productCategories.slug })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .where(or(eq(products.id, id), eq(products.slug, id)))
      .limit(1);
    if (!row) throw new ApiError(404, "Product not found.");
    const revs = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, row.p.id), eq(reviews.approved, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(50);
    return { ...row.p, category: row.category, categorySlug: row.categorySlug, reviews: revs };
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, productSchema.partial());
    const [existing] = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    if (!existing) throw new ApiError(404, "Product not found.");
    const row = await updateRow(products, eq(products.id, id), data);
    if (data.stock !== undefined && data.stock !== existing.stock) {
      await db.insert(inventoryLogs).values({
        productId: id,
        change: data.stock - existing.stock,
        reason: "Admin stock adjustment",
      });
    }
    return row;
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return guard(async () => {
    await requireAdmin();
    await db.delete(products).where(eq(products.id, id));
    return { ok: true };
  });
}