import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessSettings } from "@/db/schema";
import type { DeliveryArea, PaymentMethodSetting } from "@/db/schema";

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const rows = await db
    .select()
    .from(businessSettings)
    .where(eq(businessSettings.key, key))
    .limit(1);
  return rows[0] ? (rows[0].value as T) : fallback;
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const rows = await db.select().from(businessSettings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export const SETTING_KEYS = [
  "deliveryAreas",
  "workingHours",
  "paymentMethods",
  "contact",
  "bookingBlockedDates",
  "bookingCapacityPerDay",
  "cancellationHours",
  "freeDeliveryThreshold",
];

export type ContactInfo = {
  phone: string;
  email: string;
  address: string;
  facebook: string;
  instagram: string;
  telegram: string;
  youtube: string;
};

export const DEFAULT_AREAS: DeliveryArea[] = [
  { name: "Bole", fee: 150 },
  { name: "Store Pickup (Bole Road)", fee: 0 },
];
export const DEFAULT_METHODS: PaymentMethodSetting[] = [
  { id: "cod", name: "Cash on Delivery", enabled: true },
];