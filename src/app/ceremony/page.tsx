import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ceremonyPackages, addonServices } from "@/db/schema";
import { CeremonyView } from "@/components/ceremony-view";
import type { Package, Addon } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CeremonyPage() {
  const packages: Package[] = await db
    .select()
    .from(ceremonyPackages)
    .where(eq(ceremonyPackages.active, true))
    .orderBy(asc(ceremonyPackages.price));
  const addons: Addon[] = await db
    .select()
    .from(addonServices)
    .where(eq(addonServices.active, true))
    .orderBy(asc(addonServices.price));
  return <CeremonyView packages={packages} addons={addons} />;
}