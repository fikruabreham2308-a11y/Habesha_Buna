import type { InferSelectModel } from "drizzle-orm";
import type {
  products,
  productCategories,
  ceremonyPackages,
  addonServices,
  orders,
  orderItems,
  ceremonyBookings,
  addresses,
  reviews,
  notifications,
  promotions,
} from "@/db/schema";

export type Product = InferSelectModel<typeof products>;
export type Category = InferSelectModel<typeof productCategories>;
export type ProductWithMeta = Product & {
  category?: string | null;
  categoryAm?: string | null;
  categorySlug?: string | null;
  rating?: number;
  reviewCount?: number;
};
export type Package = InferSelectModel<typeof ceremonyPackages>;
export type Addon = InferSelectModel<typeof addonServices>;
export type OrderItem = InferSelectModel<typeof orderItems>;
export type Order = InferSelectModel<typeof orders> & {
  items: OrderItem[];
  email?: string;
};
export type Booking = InferSelectModel<typeof ceremonyBookings> & {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
};
export type Address = InferSelectModel<typeof addresses>;
export type Review = InferSelectModel<typeof reviews> & {
  productName?: string | null;
  packageName?: string | null;
};
export type Notification = InferSelectModel<typeof notifications>;
export type Promotion = InferSelectModel<typeof promotions>;
export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: Date | string;
  orderCount: number;
  bookingCount: number;
  spent: number;
};
export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  handled: boolean;
  createdAt: string;
};
export type Stats = {
  totals: {
    revenue: number;
    orders: number;
    bookings: number;
    pendingOrders: number;
    pendingBookings: number;
    completedOrders: number;
    completedBookings: number;
    customers: number;
    activeCustomers: number;
    collected: number;
    outstanding: number;
    refunded: number;
    paidCount: number;
    pendingCount: number;
  };
  daily: { label: string; value: number }[];
  monthly: { label: string; value: number }[];
  yearly: { label: string; value: number }[];
  topProducts: { name: string; qty: number; revenue: number }[];
  topPackages: { name: string; qty: number; revenue: number }[];
  growth: { label: string; value: number }[];
  recent: {
    ref: string;
    name: string;
    amount: number;
    status: string;
    at: string;
    kind: "order" | "booking";
  }[];
  orderStatusCounts: { status: string; count: number }[];
  bookingStatusCounts: { status: string; count: number }[];
};