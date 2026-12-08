import { z } from "zod";
import { db } from "@/db";
import { businessSettings } from "@/db/schema";
import { guard, readJson, requireAdmin, ApiError, isMysql } from "@/lib/api";
import { getAllSettings, SETTING_KEYS } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => getAllSettings());
}

export async function PATCH(req: Request) {
  return guard(async () => {
    await requireAdmin();
    const { key, value } = await readJson(
      req,
      z.object({ key: z.string(), value: z.unknown() }),
    );
    if (!SETTING_KEYS.includes(key))
      throw new ApiError(400, "Unknown setting key.");
    if (isMysql) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any)
        .insert(businessSettings)
        .values({ key, value })
        .onDuplicateKeyUpdate({ set: { value } });
    } else {
      await db
        .insert(businessSettings)
        .values({ key, value })
        .onConflictDoUpdate({ target: businessSettings.key, set: { value } });
    }
    return { ok: true };
  });
}