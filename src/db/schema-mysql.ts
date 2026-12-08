import {
  mysqlTable,
  varchar,
  text,
  mediumtext,
  int,
  boolean,
  timestamp,
  json,
} from "drizzle-orm/mysql-core";
import { randomUUID } from "crypto";
import type {
  ProductOptions,
  BookingAddon,
  ItemVariation,
} from "./schema-pg";

const id = () =>
  varchar("id", { length: 36 })
    .primaryKey()
    .$defaultFn(() => randomUUID());
const createdAt = () =>
  timestamp("created_at", { mode: "date" }).notNull().defaultNow();

export const users = mysqlTable("users", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 191 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull().default(""),
  role: varchar("role", { length: 16 }).notNull().default("customer"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

export const passwordResets = mysqlTable("password_resets", {
  id: id(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  used: boolean("used").notNull().default(false),
});

export const productCategories = mysqlTable("product_categories", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAm: varchar("name_am", { length: 255 }).notNull().default(""),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  description: text("description").notNull(),
  sort: int("sort").notNull().default(0),
  createdAt: createdAt(),
});

export const products = mysqlTable("products", {
  id: id(),
  categoryId: varchar("category_id", { length: 36 }).references(
    () => productCategories.id,
    { onDelete: "set null" },
  ),
  name: varchar("name", { length: 255 }).notNull(),
  nameAm: varchar("name_am", { length: 255 }).notNull().default(""),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  description: text("description").notNull(),
  origin: varchar("origin", { length: 255 }).notNull().default(""),
  tastingNotes: varchar("tasting_notes", { length: 255 }).notNull().default(""),
  price: int("price").notNull().default(0),
  image: mediumtext("image").notNull(),
  stock: int("stock").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  options: json("options").$type<ProductOptions>().notNull(),
  createdAt: createdAt(),
});

export const ceremonyPackages = mysqlTable("ceremony_packages", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAm: varchar("name_am", { length: 255 }).notNull().default(""),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  description: text("description").notNull(),
  services: json("services").$type<string[]>().notNull(),
  image: mediumtext("image").notNull(),
  price: int("price").notNull().default(0),
  durationMinutes: int("duration_minutes").notNull().default(90),
  baseGuests: int("base_guests").notNull().default(6),
  maxGuests: int("max_guests").notNull().default(20),
  extraGuestFee: int("extra_guest_fee").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const addonServices = mysqlTable("addon_services", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAm: varchar("name_am", { length: 255 }).notNull().default(""),
  description: text("description").notNull(),
  price: int("price").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const ceremonyBookings = mysqlTable("ceremony_bookings", {
  id: id(),
  ref: varchar("ref", { length: 32 }).notNull(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  packageId: varchar("package_id", { length: 36 }).references(
    () => ceremonyPackages.id,
    { onDelete: "set null" },
  ),
  packageName: varchar("package_name", { length: 255 }).notNull(),
  eventType: varchar("event_type", { length: 32 }).notNull(),
  eventDate: varchar("event_date", { length: 10 }).notNull(),
  eventTime: varchar("event_time", { length: 5 }).notNull(),
  location: text("location").notNull(),
  guests: int("guests").notNull(),
  addons: json("addons").$type<BookingAddon[]>().notNull(),
  specialInstructions: text("special_instructions").notNull(),
  basePrice: int("base_price").notNull().default(0),
  extrasTotal: int("extras_total").notNull().default(0),
  addonsTotal: int("addons_total").notNull().default(0),
  totalPrice: int("total_price").notNull().default(0),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  attendant: varchar("attendant", { length: 255 }).notNull().default(""),
  paymentStatus: varchar("payment_status", { length: 16 }).notNull().default("pending"),
  paymentMethod: varchar("payment_method", { length: 32 }).notNull().default("cod"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const orders = mysqlTable("orders", {
  id: id(),
  ref: varchar("ref", { length: 32 }).notNull(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  customerName: varchar("customer_name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  area: varchar("area", { length: 128 }).notNull(),
  addressDetails: text("address_details").notNull(),
  notes: text("notes").notNull(),
  subtotal: int("subtotal").notNull().default(0),
  deliveryFee: int("delivery_fee").notNull().default(0),
  discount: int("discount").notNull().default(0),
  promoCode: varchar("promo_code", { length: 64 }).notNull().default(""),
  total: int("total").notNull().default(0),
  paymentMethod: varchar("payment_method", { length: 32 }).notNull().default("cod"),
  paymentStatus: varchar("payment_status", { length: 16 }).notNull().default("pending"),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  courier: varchar("courier", { length: 255 }).notNull().default(""),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const orderItems = mysqlTable("order_items", {
  id: id(),
  orderId: varchar("order_id", { length: 36 })
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: varchar("product_id", { length: 36 }).references(
    () => products.id,
    { onDelete: "set null" },
  ),
  name: varchar("name", { length: 255 }).notNull(),
  image: mediumtext("image").notNull(),
  unitPrice: int("unit_price").notNull(),
  quantity: int("quantity").notNull(),
  variation: json("variation").$type<ItemVariation>().notNull(),
});

export const addresses = mysqlTable("addresses", {
  id: id(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 64 }).notNull().default("Home"),
  recipient: varchar("recipient", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  area: varchar("area", { length: 128 }).notNull(),
  details: text("details").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
});

export const payments = mysqlTable("payments", {
  id: id(),
  orderId: varchar("order_id", { length: 36 }).references(() => orders.id, {
    onDelete: "cascade",
  }),
  bookingId: varchar("booking_id", { length: 36 }).references(
    () => ceremonyBookings.id,
    { onDelete: "cascade" },
  ),
  userId: varchar("user_id", { length: 36 }).references(() => users.id, {
    onDelete: "set null",
  }),
  amount: int("amount").notNull(),
  method: varchar("method", { length: 32 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  reference: varchar("reference", { length: 64 }).notNull().default(""),
  createdAt: createdAt(),
});

export const deliveries = mysqlTable("deliveries", {
  id: id(),
  orderId: varchar("order_id", { length: 36 })
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  area: varchar("area", { length: 128 }).notNull(),
  fee: int("fee").notNull().default(0),
  address: text("address").notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  courier: varchar("courier", { length: 255 }).notNull().default(""),
  notes: text("notes").notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const reviews = mysqlTable("reviews", {
  id: id(),
  userId: varchar("user_id", { length: 36 }).references(() => users.id, {
    onDelete: "set null",
  }),
  authorName: varchar("author_name", { length: 255 }).notNull(),
  productId: varchar("product_id", { length: 36 }).references(
    () => products.id,
    { onDelete: "cascade" },
  ),
  packageId: varchar("package_id", { length: 36 }).references(
    () => ceremonyPackages.id,
    { onDelete: "cascade" },
  ),
  rating: int("rating").notNull(),
  comment: text("comment").notNull(),
  approved: boolean("approved").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  createdAt: createdAt(),
});

export const notifications = mysqlTable("notifications", {
  id: id(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 16 }).notNull().default("info"),
  read: boolean("read").notNull().default(false),
  createdAt: createdAt(),
});

export const promotions = mysqlTable("promotions", {
  id: id(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  type: varchar("type", { length: 16 }).notNull().default("percent"),
  value: int("value").notNull(),
  minOrder: int("min_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at", { mode: "date" }),
  createdAt: createdAt(),
});

export const inventoryLogs = mysqlTable("inventory_logs", {
  id: id(),
  productId: varchar("product_id", { length: 36 })
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  change: int("change").notNull(),
  reason: varchar("reason", { length: 255 }).notNull().default(""),
  createdAt: createdAt(),
});

export const businessSettings = mysqlTable("business_settings", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: json("value").notNull(),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 191 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull().default(""),
  subject: varchar("subject", { length: 255 }).notNull().default(""),
  message: text("message").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});