import { z } from "zod";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  ceremonyBookings, ceremonyPackages, addonServices, payments, users, notifications,
} from "@/db/schema";
import { guard, readJson, requireUser, ApiError, makeRef, insertRow } from "@/lib/api";
import { getSetting } from "@/lib/settings";
import { EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  packageId: z.string().min(1, "Please select a package."),
  eventType: z.string().refine((v) => EVENT_TYPES.some((e) => e.value === v), "Choose an event type."),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
  eventTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a time."),
  location: z.string().trim().min(3, "Please enter the event location."),
  guests: z.number().int().min(1, "At least one guest is required.").max(500),
  addonIds: z.array(z.string()).default([]),
  specialInstructions: z.string().max(1000).default(""),
  paymentMethod: z.string().default("cod"),
});

export async function GET(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const mine = new URL(req.url).searchParams.get("mine") === "1";
    const rows = await db
      .select({
        b: ceremonyBookings,
        customerName: users.name,
        customerEmail: users.email,
        customerPhone: users.phone,
      })
      .from(ceremonyBookings)
      .innerJoin(users, eq(ceremonyBookings.userId, users.id))
      .where(user.role === "admin" && !mine ? undefined : eq(ceremonyBookings.userId, user.id))
      .orderBy(desc(ceremonyBookings.createdAt))
      .limit(300);
    return rows.map((r) => ({
      ...r.b,
      customerName: r.customerName,
      customerEmail: r.customerEmail,
      customerPhone: r.customerPhone,
    }));
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const data = await readJson(req, createSchema);

    const [pkg] = await db
      .select()
      .from(ceremonyPackages)
      .where(eq(ceremonyPackages.id, data.packageId))
      .limit(1);
    if (!pkg || !pkg.active) throw new ApiError(400, "This package is not available.");
    if (data.guests > pkg.maxGuests)
      throw new ApiError(400, `This package hosts up to ${pkg.maxGuests} guests. Choose a larger package for bigger events.`);

    const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
    if (data.eventDate < tomorrow)
      throw new ApiError(400, "Please book at least one day in advance.");
    const blocked = await getSetting<string[]>("bookingBlockedDates", []);
    if (blocked.includes(data.eventDate))
      throw new ApiError(400, "We are fully unavailable on this date. Please pick another day.");
    const capacity = await getSetting<number>("bookingCapacityPerDay", 3);
    const sameDay = await db
      .select({ id: ceremonyBookings.id })
      .from(ceremonyBookings)
      .where(
        and(
          eq(ceremonyBookings.eventDate, data.eventDate),
          ne(ceremonyBookings.status, "cancelled"),
        ),
      );
    if (sameDay.length >= capacity)
      throw new ApiError(400, "This date is fully booked. Please choose another date.");

    const addons = data.addonIds.length
      ? await db
          .select()
          .from(addonServices)
          .where(and(inArray(addonServices.id, data.addonIds), eq(addonServices.active, true)))
      : [];
    const extrasTotal = Math.max(0, data.guests - pkg.baseGuests) * pkg.extraGuestFee;
    const addonsTotal = addons.reduce((s, a) => s + a.price, 0);
    const totalPrice = pkg.price + extrasTotal + addonsTotal;
    const ref = makeRef("BK");

    const booking = await db.transaction(async (tx) => {
      const b = await insertRow(ceremonyBookings, {
        ref, userId: user.id, packageId: pkg.id, packageName: pkg.name,
        eventType: data.eventType, eventDate: data.eventDate, eventTime: data.eventTime,
        location: data.location, guests: data.guests,
        addons: addons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
        specialInstructions: data.specialInstructions,
        basePrice: pkg.price, extrasTotal, addonsTotal, totalPrice,
        paymentMethod: data.paymentMethod,
      }, tx);
      await tx.insert(payments).values({
        bookingId: b.id, userId: user.id, amount: totalPrice, method: data.paymentMethod,
      });
      await tx.insert(notifications).values({
        userId: user.id, title: `Booking ${ref} received`,
        message: `${pkg.name} on ${data.eventDate} at ${data.eventTime}. We will confirm shortly.`,
        type: "booking",
      });
      const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
      if (admins.length)
        await tx.insert(notifications).values(
          admins.map((a) => ({
            userId: a.id, title: "New ceremony booking",
            message: `${user.name} requested ${pkg.name} on ${data.eventDate}.`,
            type: "booking",
          })),
        );
      return b;
    });

    return { id: booking.id, ref, totalPrice };
  });
}