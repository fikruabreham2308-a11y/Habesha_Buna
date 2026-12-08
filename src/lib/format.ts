export function etb(n: number): string {
  return `Br ${Math.round(n).toLocaleString("en-US")}`;
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function fmtDate(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fmtDateTime(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const ORDER_FLOW = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
] as const;

export const ORDER_STATUSES: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  confirmed: { label: "Confirmed", cls: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" },
  preparing: { label: "Preparing", cls: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300" },
  ready_for_pickup: { label: "Ready for Pickup", cls: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300" },
  out_for_delivery: { label: "Out for Delivery", cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300" },
  delivered: { label: "Delivered", cls: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
};

export const BOOKING_FLOW = [
  "pending",
  "confirmed",
  "preparing",
  "attendant_assigned",
  "in_progress",
  "completed",
] as const;

export const BOOKING_STATUSES: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  confirmed: { label: "Confirmed", cls: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" },
  preparing: { label: "Preparing", cls: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300" },
  attendant_assigned: { label: "Attendant Assigned", cls: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300" },
  in_progress: { label: "In Progress", cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300" },
  completed: { label: "Completed", cls: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
};

export const EVENT_TYPES = [
  { value: "family", label: "Family Gathering", am: "የቤተሰብ ስብሰባ" },
  { value: "wedding", label: "Wedding", am: "ሠርግ" },
  { value: "birthday", label: "Birthday", am: "የልደት በዓል" },
  { value: "cultural", label: "Cultural Celebration", am: "ባህላዊ በዓል" },
  { value: "business", label: "Business Meeting", am: "የንግድ ስብሰባ" },
  { value: "other", label: "Other Special Event", am: "ሌላ ልዩ ዝግጅት" },
];

export function eventTypeLabel(v: string) {
  return EVENT_TYPES.find((e) => e.value === v)?.label ?? v;
}

export const TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
];

export function paymentLabel(status: string) {
  return status === "paid" ? "Paid" : status === "refunded" ? "Refunded" : "Pending";
}
