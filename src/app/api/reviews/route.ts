import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews, products, ceremonyPackages } from "@/db/schema";
import { guard, readJson, requireUser, requireAdmin, ApiError, insertRow, updateRow } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return guard(async () => {
    const sp = new URL(req.url).searchParams;
    if (sp.get("admin") === "1") {
      await requireAdmin();
      const rows = await db
        .select({
          r: reviews,
          productName: products.name,
          packageName: ceremonyPackages.name,
        })
        .from(reviews)
        .leftJoin(products, eq(reviews.productId, products.id))
        .leftJoin(ceremonyPackages, eq(reviews.packageId, ceremonyPackages.id))
        .orderBy(desc(reviews.createdAt))
        .limit(200);
      return rows.map((x) => ({ ...x.r, productName: x.productName, packageName: x.packageName }));
    }
    if (sp.get("featured") === "1") {
      return db
        .select()
        .from(reviews)
        .where(eq(reviews.featured, true))
        .orderBy(desc(reviews.createdAt))
        .limit(6);
    }
    throw new ApiError(400, "Missing filter.");
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const data = await readJson(
      req,
      z.object({
        productId: z.string().optional(),
        packageId: z.string().optional(),
        rating: z.number().int().min(1, "Choose a rating.").max(5),
        comment: z.string().trim().min(5, "Please write a short comment.").max(1000),
      }),
    );
    if (!data.productId && !data.packageId)
      throw new ApiError(400, "Review must target a product or package.");
    const row = await insertRow(reviews, {
      userId: user.id,
      authorName: user.name,
      productId: data.productId ?? null,
      packageId: data.packageId ?? null,
      rating: data.rating,
      comment: data.comment,
    });
    return { ok: true, id: row.id };
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing review id.");
    const data = await readJson(
      req,
      z.object({ approved: z.boolean().optional(), featured: z.boolean().optional() }),
    );
    const row = await updateRow(reviews, eq(reviews.id, id), data);
    if (!row) throw new ApiError(404, "Review not found.");
    return row;
  });
}

export async function DELETE(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing review id.");
    await db.delete(reviews).where(eq(reviews.id, id));
    return { ok: true };
  });
}