import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { productCategories } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, insertRow, updateRow } from "@/lib/api";
import { slugify } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Category name is required."),
  nameAm: z.string().trim().default(""),
  description: z.string().default(""),
  sort: z.number().int().default(0),
});

export async function GET() {
  return guard(async () =>
    db.select().from(productCategories).orderBy(asc(productCategories.sort)),
  );
}

export async function POST(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, schema);
    let slug = slugify(data.name) || "category";
    const dupe = await db
      .select({ id: productCategories.id })
      .from(productCategories)
      .where(eq(productCategories.slug, slug))
      .limit(1);
    if (dupe.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    return insertRow(productCategories, { ...data, slug });
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing category id.");
    const data = await readJson(req, schema.partial());
    const row = await updateRow(productCategories, eq(productCategories.id, id), data);
    if (!row) throw new ApiError(404, "Category not found.");
    return row;
  });
}

export async function DELETE(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing category id.");
    await db.delete(productCategories).where(eq(productCategories.id, id));
    return { ok: true };
  });
}