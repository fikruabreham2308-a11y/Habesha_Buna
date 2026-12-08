import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, productCategories, ceremonyPackages, reviews } from "@/db/schema";
import { HomeView } from "@/components/home";
import type { ProductWithMeta, Package, Review } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredRows = await db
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
    .where(and(eq(products.active, true), eq(products.featured, true)))
    .groupBy(products.id, productCategories.name, productCategories.nameAm, productCategories.slug)
    .orderBy(desc(products.createdAt))
    .limit(4);
  const featured: ProductWithMeta[] = featuredRows.map((r) => ({
    ...r.p,
    category: r.category,
    categoryAm: r.categoryAm,
    categorySlug: r.categorySlug,
    rating: Number(r.rating),
    reviewCount: Number(r.reviewCount),
  }));
  const packages: Package[] = await db
    .select()
    .from(ceremonyPackages)
    .where(eq(ceremonyPackages.active, true))
    .orderBy(desc(ceremonyPackages.featured))
    .limit(3);
  const testimonials: Review[] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.featured, true), eq(reviews.approved, true)))
    .orderBy(desc(reviews.createdAt))
    .limit(3);

  return <HomeView featured={featured} packages={packages} testimonials={testimonials} />;
}