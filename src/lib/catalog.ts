import { z } from "zod";

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export const optionsSchema = z.object({
  weights: z
    .array(z.object({ label: z.string(), price: z.number().int().min(0) }))
    .default([]),
  roasts: z.array(z.string()).default([]),
  grinds: z.array(z.string()).default([]),
  sizes: z.array(z.string()).default([]),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required."),
  nameAm: z.string().trim().default(""),
  categoryId: z.string().nullable().default(null),
  description: z.string().default(""),
  origin: z.string().default(""),
  tastingNotes: z.string().default(""),
  price: z.number().int().min(0, "Price must be positive."),
  image: z.string().default(""),
  stock: z.number().int().min(0).default(0),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  options: optionsSchema.default({ weights: [], roasts: [], grinds: [], sizes: [] }),
});

export const packageSchema = z.object({
  name: z.string().trim().min(2, "Package name is required."),
  nameAm: z.string().trim().default(""),
  description: z.string().default(""),
  services: z.array(z.string()).default([]),
  image: z.string().default(""),
  price: z.number().int().min(0),
  durationMinutes: z.number().int().min(15).default(90),
  baseGuests: z.number().int().min(1).default(6),
  maxGuests: z.number().int().min(1).default(20),
  extraGuestFee: z.number().int().min(0).default(0),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
});