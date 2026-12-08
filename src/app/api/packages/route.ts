import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ceremonyPackages } from "@/db/schema";
import { guard, readJson, requireAdmin, insertRow } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { slugify, packageSchema } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return guard(async () => {
    const sp = new URL(req.url).searchParams;
    const all = sp.get("all") === "1";
    const user = all ? await getSessionUser() : null;
    const includeInactive = all && user?.role === "admin";
    return db
      .select()
      .from(ceremonyPackages)
      .where(includeInactive ? undefined : eq(ceremonyPackages.active, true))
      .orderBy(desc(ceremonyPackages.featured), asc(ceremonyPackages.price));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, packageSchema);
    let slug = slugify(data.name) || "package";
    const dupe = await db
      .select({ id: ceremonyPackages.id })
      .from(ceremonyPackages)
      .where(eq(ceremonyPackages.slug, slug))
      .limit(1);
    if (dupe.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    return insertRow(ceremonyPackages, { ...data, slug });
  });
}