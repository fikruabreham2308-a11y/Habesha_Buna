/**
 * Dialect-aware schema selector.
 * - PostgreSQL (default, used by this sandbox preview)
 * - MySQL / MariaDB (set DB_CLIENT=mysql or a mysql:// DATABASE_URL — e.g. XAMPP)
 *
 * All app code imports tables from here; at runtime the correct dialect's
 * table objects are provided. Types are kept as the PostgreSQL shapes so the
 * whole codebase shares one set of row types.
 */
import * as pg from "./schema-pg";
import * as my from "./schema-mysql";

export const isMysql =
  process.env.DB_CLIENT === "mysql" ||
  (process.env.DATABASE_URL ?? "").startsWith("mysql");

const pick = <K extends keyof typeof pg>(k: K): (typeof pg)[K] =>
  (isMysql ? (my as Record<string, unknown>)[k] : pg[k]) as (typeof pg)[K];

export const users = pick("users");
export const sessions = pick("sessions");
export const passwordResets = pick("passwordResets");
export const productCategories = pick("productCategories");
export const products = pick("products");
export const ceremonyPackages = pick("ceremonyPackages");
export const addonServices = pick("addonServices");
export const ceremonyBookings = pick("ceremonyBookings");
export const orders = pick("orders");
export const orderItems = pick("orderItems");
export const addresses = pick("addresses");
export const payments = pick("payments");
export const deliveries = pick("deliveries");
export const reviews = pick("reviews");
export const notifications = pick("notifications");
export const promotions = pick("promotions");
export const inventoryLogs = pick("inventoryLogs");
export const businessSettings = pick("businessSettings");
export const contactMessages = pick("contactMessages");

export type ProductOptions = pg.ProductOptions;
export type BookingAddon = pg.BookingAddon;
export type ItemVariation = pg.ItemVariation;
export type DeliveryArea = pg.DeliveryArea;
export type PaymentMethodSetting = pg.PaymentMethodSetting;