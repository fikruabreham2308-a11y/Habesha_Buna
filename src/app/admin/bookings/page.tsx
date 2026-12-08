"use client";
import { useCallback, useEffect, useState } from "react";
import { Search, ChevronDown, ChevronUp, CalendarHeart, UserCheck } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx, fmtDate, BOOKING_STATUSES, eventTypeLabel, paymentLabel } from "@/lib/format";
import { Spinner, StatusBadge, EmptyState } from "@/components/ui";
import type { Booking } from "@/lib/types";

export default function AdminBookings() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [attendant, setAttendant] = useState("");

  const load = useCallback(() => {
    fetch("/api/bookings")
      .then((r) => r.json())
      .then((d) => setBookings(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Update failed", "error");
    else { toast("Booking updated."); load(); }
  };

  const filtered = bookings.filter((b) =>
    (status === "all" || b.status === status) &&
    (!q || b.ref.toLowerCase().includes(q.toLowerCase()) ||
      (b.customerName ?? "").toLowerCase().includes(q.toLowerCase()) ||
      b.packageName.toLowerCase().includes(q.toLowerCase())),
  );

  const dateCounts = new Map<string, number>();
  bookings.filter((b) => b.status !== "cancelled").forEach((b) => dateCounts.set(b.eventDate, (dateCounts.get(b.eventDate) ?? 0) + 1));

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Ceremony Bookings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Confirm requests, assign attendants and record payments</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, customer, package…" className="input !pl-10" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-56">
          <option value="all">All statuses</option>
          {Object.entries(BOOKING_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={CalendarHeart} title="No bookings match" />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="card overflow-hidden">
              <button onClick={() => { setOpenId(openId === b.id ? null : b.id); setAttendant(b.attendant); }} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{b.ref} · {b.packageName}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {b.customerName} · {fmtDate(b.eventDate)} at {b.eventTime} · {b.guests} guests
                    {(dateCounts.get(b.eventDate) ?? 0) > 1 && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        {dateCounts.get(b.eventDate)} events this day
                      </span>
                    )}
                  </p>
                </div>
                <StatusBadge status={b.status} map={BOOKING_STATUSES} />
                <span className="rounded-full bg-[var(--bg2)] px-2.5 py-1 text-[11px] font-bold">{paymentLabel(b.paymentStatus)}</span>
                <p className="text-sm font-bold">{etb(b.totalPrice)}</p>
                {openId === b.id ? <ChevronUp className="h-4 w-4 text-[var(--muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--muted)]" />}
              </button>
              {openId === b.id && (
                <div className="grid gap-5 border-t border-[var(--line)] p-5 lg:grid-cols-2">
                  <div className="space-y-2 rounded-xl bg-[var(--bg2)] p-4 text-[13px]">
                    <p><strong>Customer:</strong> {b.customerName} · {b.customerEmail} · {b.customerPhone}</p>
                    <p><strong>Event:</strong> {eventTypeLabel(b.eventType)} · {fmtDate(b.eventDate)} at {b.eventTime}</p>
                    <p><strong>Location:</strong> {b.location}</p>
                    <p><strong>Guests:</strong> {b.guests}</p>
                    {b.addons.length > 0 && <p><strong>Add-ons:</strong> {b.addons.map((a) => `${a.name} (${etb(a.price)})`).join(", ")}</p>}
                    {b.specialInstructions && <p><strong>Instructions:</strong> {b.specialInstructions}</p>}
                    <p><strong>Price:</strong> {etb(b.basePrice)} base + {etb(b.extrasTotal)} guests + {etb(b.addonsTotal)} add-ons = <strong>{etb(b.totalPrice)}</strong></p>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {b.status === "pending" && (
                        <>
                          <button onClick={() => patch(b.id, { status: "confirmed" })} className="btn-primary flex-1 !py-2.5 text-xs">Confirm request</button>
                          <button onClick={() => patch(b.id, { action: "cancel" })} className="btn-outline flex-1 !border-red-300 !py-2.5 text-xs !text-red-500">Reject</button>
                        </>
                      )}
                    </div>
                    <div>
                      <p className="label">Booking status</p>
                      <select value={b.status} onChange={(e) => patch(b.id, { status: e.target.value })} className="input">
                        {Object.entries(BOOKING_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="label">Ceremony attendant</p>
                      <div className="flex gap-2">
                        <input value={attendant} onChange={(e) => setAttendant(e.target.value)} placeholder="e.g. Marta Hailu" className="input" />
                        <button
                          onClick={() => patch(b.id, { attendant, ...(attendant && b.status === "confirmed" ? { status: "attendant_assigned" } : {}) })}
                          className="btn-outline shrink-0 !px-4"
                        >
                          <UserCheck className="h-4 w-4" /> Assign
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="label">Payment ({b.paymentMethod.toUpperCase()})</p>
                      <div className="flex gap-2">
                        {["pending", "paid", "refunded"].map((s) => (
                          <button
                            key={s}
                            onClick={() => patch(b.id, { paymentStatus: s })}
                            className={cx(
                              "flex-1 rounded-full border px-3 py-2 text-xs font-bold capitalize",
                              b.paymentStatus === s ? "border-[var(--gold)] bg-[var(--gold-soft)]" : "border-[var(--line)] text-[var(--muted)]",
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}