import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { randomUUID } from "crypto";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => randomUUID());
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type ProductOptions = {
  weights: { label: string; price: number }[];
  roasts: string[];
  grinds: string[];
  sizes: string[];
};
export type BookingAddon = { id: string; name: string; price: number };
export type ItemVariation = {
  weight?: string;
  roast?: string;
  grind?: string;
  size?: string;
};
export type DeliveryArea = { name: string; fee: number };
export type PaymentMethodSetting = {
  id: string;
  name: string;
  nameAm?: string;
  enabled: boolean;
  note?: string;
};

export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: text("phone").notNull().default(""),
  role: text("role").notNull().default("customer"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const passwordResets = pgTable("password_resets", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  used: boolean("used").notNull().default(false),
});

export const productCategories = pgTable("product_categories", {
  id: id(),
  name: text("name").notNull(),
  nameAm: text("name_am").notNull().default(""),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  sort: integer("sort").notNull().default(0),
  createdAt: createdAt(),
});

export const products = pgTable("products", {
  id: id(),
  categoryId: text("category_id").references(() => productCategories.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  nameAm: text("name_am").notNull().default(""),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  origin: text("origin").notNull().default(""),
  tastingNotes: text("tasting_notes").notNull().default(""),
  price: integer("price").notNull().default(0),
  image: text("image").notNull().default(""),
  stock: integer("stock").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  options: jsonb("options")
    .$type<ProductOptions>()
    .notNull()
    .default({ weights: [], roasts: [], grinds: [], sizes: [] }),
  createdAt: createdAt(),
});

export const ceremonyPackages = pgTable("ceremony_packages", {
  id: id(),
  name: text("name").notNull(),
  nameAm: text("name_am").notNull().default(""),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  services: jsonb("services").$type<string[]>().notNull().default([]),
  image: text("image").notNull().default(""),
  price: integer("price").notNull().default(0),
  durationMinutes: integer("duration_minutes").notNull().default(90),
  baseGuests: integer("base_guests").notNull().default(6),
  maxGuests: integer("max_guests").notNull().default(20),
  extraGuestFee: integer("extra_guest_fee").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const addonServices = pgTable("addon_services", {
  id: id(),
  name: text("name").notNull(),
  nameAm: text("name_am").notNull().default(""),
  description: text("description").notNull().default(""),
  price: integer("price").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const ceremonyBookings = pgTable("ceremony_bookings", {
  id: id(),
  ref: text("ref").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  packageId: text("package_id").references(() => ceremonyPackages.id, {
    onDelete: "set null",
  }),
  packageName: text("package_name").notNull(),
  eventType: text("event_type").notNull(),
  eventDate: text("event_date").notNull(),
  eventTime: text("event_time").notNull(),
  location: text("location").notNull(),
  guests: integer("guests").notNull(),
  addons: jsonb("addons").$type<BookingAddon[]>().notNull().default([]),
  specialInstructions: text("special_instructions").notNull().default(""),
  basePrice: integer("base_price").notNull().default(0),
  extrasTotal: integer("extras_total").notNull().default(0),
  addonsTotal: integer("addons_total").notNull().default(0),
  totalPrice: integer("total_price").notNull().default(0),
  status: text("status").notNull().default("pending"),
  attendant: text("attendant").notNull().default(""),
  paymentStatus: text("payment_status").notNull().default("pending"),
  paymentMethod: text("payment_method").notNull().default("cod"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orders = pgTable("orders", {
  id: id(),
  ref: text("ref").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  area: text("area").notNull(),
  addressDetails: text("address_details").notNull(),
  notes: text("notes").notNull().default(""),
  subtotal: integer("subtotal").notNull().default(0),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  discount: integer("discount").notNull().default(0),
  promoCode: text("promo_code").notNull().default(""),
  total: integer("total").notNull().default(0),
  paymentMethod: text("payment_method").notNull().default("cod"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  status: text("status").notNull().default("pending"),
  courier: text("courier").notNull().default(""),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  image: text("image").notNull().default(""),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  variation: jsonb("variation").$type<ItemVariation>().notNull().default({}),
});

export const addresses = pgTable("addresses", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Home"),
  recipient: text("recipient").notNull(),
  phone: text("phone").notNull(),
  area: text("area").notNull(),
  details: text("details").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
});

export const payments = pgTable("payments", {
  id: id(),
  orderId: text("order_id").references(() => orders.id, {
    onDelete: "cascade",
  }),
  bookingId: text("booking_id").references(() => ceremonyBookings.id, {
    onDelete: "cascade",
  }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  amount: integer("amount").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull().default("pending"),
  reference: text("reference").notNull().default(""),
  createdAt: createdAt(),
});

export const deliveries = pgTable("deliveries", {
  id: id(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  area: text("area").notNull(),
  fee: integer("fee").notNull().default(0),
  address: text("address").notNull(),
  phone: text("phone").notNull(),
  status: text("status").notNull().default("pending"),
  courier: text("courier").notNull().default(""),
  notes: text("notes").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: id(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  productId: text("product_id").references(() => products.id, {
    onDelete: "cascade",
  }),
  packageId: text("package_id").references(() => ceremonyPackages.id, {
    onDelete: "cascade",
  }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  approved: boolean("approved").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  createdAt: createdAt(),
});

export const notifications = pgTable("notifications", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  message: text("message").notNull().default(""),
  type: text("type").notNull().default("info"),
  read: boolean("read").notNull().default(false),
  createdAt: createdAt(),
});

export const promotions = pgTable("promotions", {
  id: id(),
  code: text("code").notNull().unique(),
  type: text("type").notNull().default("percent"),
  value: integer("value").notNull(),
  minOrder: integer("min_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const inventoryLogs = pgTable("inventory_logs", {
  id: id(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  change: integer("change").notNull(),
  reason: text("reason").notNull().default(""),
  createdAt: createdAt(),
});

export const businessSettings = pgTable("business_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export const contactMessages = pgTable("contact_messages", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  subject: text("subject").notNull().default(""),
  message: text("message").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});