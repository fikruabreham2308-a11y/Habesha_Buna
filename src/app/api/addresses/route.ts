import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { guard, readJson, requireUser, ApiError, insertRow, updateRow } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  label: z.string().trim().min(1).default("Home"),
  recipient: z.string().trim().min(2, "Recipient name is required."),
  phone: z.string().trim().min(9, "Valid phone number required."),
  area: z.string().min(1, "Choose an area."),
  details: z.string().trim().min(3, "Address details required."),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  return guard(async () => {
    const user = await requireUser();
    return db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, user.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const data = await readJson(req, schema);
    if (data.isDefault)
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, user.id));
    return insertRow(addresses, { ...data, userId: user.id });
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing address id.");
    const data = await readJson(req, schema.partial());
    if (data.isDefault)
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, user.id));
    const row = await updateRow(
      addresses,
      and(eq(addresses.id, id), eq(addresses.userId, user.id))!,
      data,
    );
    if (!row) throw new ApiError(404, "Address not found.");
    return row;
  });
}

export async function DELETE(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing address id.");
    await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));
    return { ok: true };
  });
}