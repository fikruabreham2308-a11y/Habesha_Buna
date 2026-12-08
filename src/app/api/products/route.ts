import { and, eq, or, asc, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, productCategories, reviews, inventoryLogs } from "@/db/schema";
import { guard, readJson, requireAdmin, insertRow, likeOp } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { slugify, productSchema } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return guard(async () => {
    const sp = new URL(req.url).searchParams;
    const q = sp.get("q")?.trim();
    const category = sp.get("category");
    const sort = sp.get("sort") ?? "new";
    const featured = sp.get("featured") === "1";
    const all = sp.get("all") === "1";
    const user = all ? await getSessionUser() : null;
    const includeInactive = all && user?.role === "admin";

    const conditions = [];
    if (!includeInactive) conditions.push(eq(products.active, true));
    if (featured) conditions.push(eq(products.featured, true));
    if (category && category !== "all")
      conditions.push(eq(productCategories.slug, category));
    if (q)
      conditions.push(
        or(
          likeOp(products.name, `%${q}%`),
          likeOp(products.nameAm, `%${q}%`),
          likeOp(products.description, `%${q}%`),
          likeOp(products.origin, `%${q}%`),
        ),
      );
    const orderBy =
      sort === "price_asc"
        ? asc(products.price)
        : sort === "price_desc"
          ? desc(products.price)
          : desc(products.createdAt);

    // CASE-based aggregates work on both PostgreSQL and MySQL.
    const rows = await db
      .select({
        p: products,
        category: productCategories.name,
        categoryAm: productCategories.nameAm,
        categorySlug: productCategories.slug,
        rating: sql<number>`coalesce(round(avg(case when ${reviews.approved} then ${reviews.rating} end), 1), 0)`,
        reviewCount: sql<number>`coalesce(sum(case when ${reviews.approved} then 1 else 0 end), 0)`,
      })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .leftJoin(reviews, eq(reviews.productId, products.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .groupBy(products.id, productCategories.name, productCategories.nameAm, productCategories.slug)
      .orderBy(orderBy)
      .limit(200);

    return rows.map((r) => ({
      ...r.p,
      category: r.category,
      categoryAm: r.categoryAm,
      categorySlug: r.categorySlug,
      rating: Number(r.rating),
      reviewCount: Number(r.reviewCount),
    }));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, productSchema);
    let slug = slugify(data.name) || "product";
    const dupe = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    if (dupe.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const row = await insertRow(products, { ...data, slug });
    if (data.stock > 0)
      await db
        .insert(inventoryLogs)
        .values({ productId: row.id, change: data.stock, reason: "Initial stock" });
    return row;
  });
}