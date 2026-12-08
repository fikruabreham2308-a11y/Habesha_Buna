import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, users, notifications } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    await requireAdmin();
    return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(100);
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const data = await readJson(
      req,
      z.object({
        name: z.string().trim().min(2, "Please enter your name."),
        email: z.string().trim().email("Please enter a valid email."),
        phone: z.string().trim().max(20).default(""),
        subject: z.string().trim().max(120).default(""),
        message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
      }),
    );
    await db.insert(contactMessages).values(data);
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
    if (admins.length)
      await db.insert(notifications).values(
        admins.map((a) => ({
          userId: a.id,
          title: "New contact message",
          message: `${data.name}: ${data.subject || data.message.slice(0, 60)}`,
          type: "info",
        })),
      );
    return { ok: true };
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Missing message id.");
    await db.update(contactMessages).set({ handled: true }).where(eq(contactMessages.id, id));
    return { ok: true };
  });
}