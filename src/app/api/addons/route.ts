import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { addonServices } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, insertRow, updateRow } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Service name is required."),
  nameAm: z.string().trim().default(""),
  description: z.string().default(""),
  price: z.number().int().min(0),
  active: z.boolean().default(true),
});

export async function GET(req: Request) {
  return guard(async () => {
    const all = new URL(req.url).searchParams.get("all") === "1";
    const user = all ? await getSessionUser() : null;
    const includeInactive = all && user?.role === "admin";
    return db
      .select()
      .from(addonServices)
      .where(includeInactive ? undefined : eq(addonServices.active, true))
      .orderBy(asc(addonServices.price));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const data = await readJson(req, schema);
    return insertRow(addonServices, data);
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing service id.");
    const data = await readJson(req, schema.partial());
    const row = await updateRow(addonServices, eq(addonServices.id, id), data);
    if (!row) throw new ApiError(404, "Service not found.");
    return row;
  });
}

export async function DELETE(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing service id.");
    await db.delete(addonServices).where(eq(addonServices.id, id));
    return { ok: true };
  });
}