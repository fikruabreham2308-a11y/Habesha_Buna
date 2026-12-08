import { and, desc, eq, ne, or, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { products, productCategories, reviews } from "@/db/schema";
import { ProductDetail } from "@/components/product-detail";
import type { ProductWithMeta, Review } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [row] = await db
    .select({ p: products, category: productCategories.name, categoryAm: productCategories.nameAm, categorySlug: productCategories.slug })
    .from(products)
    .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(or(eq(products.slug, slug), eq(products.id, slug)))
    .limit(1);
  if (!row || !row.p.active) notFound();

  const revs: Review[] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.productId, row.p.id), eq(reviews.approved, true)))
    .orderBy(desc(reviews.createdAt))
    .limit(30);
  const [agg] = await db
    .select({
      avg: sql<number>`coalesce(round(avg(${reviews.rating}), 1), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, row.p.id), eq(reviews.approved, true)));

  let related: ProductWithMeta[] = [];
  if (row.p.categoryId) {
    related = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.categoryId, row.p.categoryId),
          eq(products.active, true),
          ne(products.id, row.p.id),
        ),
      )
      .limit(4);
  }

  return (
    <ProductDetail
      p={{ ...row.p, category: row.category, categoryAm: row.categoryAm, categorySlug: row.categorySlug }}
      reviews={revs}
      rating={Number(agg.avg)}
      reviewCount={Number(agg.count)}
      related={related}
    />
  );
}