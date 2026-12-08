import { z } from "zod";
import { desc, eq, inArray, and } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { guard, readJson, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    const user = await requireUser();
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const data = await readJson(
      req,
      z.object({ all: z.boolean().optional(), ids: z.array(z.string()).optional() }),
    );
    if (data.all) {
      await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, user.id));
    } else if (data.ids?.length) {
      await db
        .update(notifications)
        .set({ read: true })
        .where(
          and(
            eq(notifications.userId, user.id),
            inArray(notifications.id, data.ids),
          ),
        );
    }
    return { ok: true };
  });
}