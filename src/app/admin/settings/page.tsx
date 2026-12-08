"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2, Save, CalendarX, Truck, CreditCard, Clock, Phone, Gauge } from "lucide-react";
import { useToast } from "@/lib/toast";
import { cx } from "@/lib/format";
import { Spinner, Field } from "@/components/ui";
import type { DeliveryArea, PaymentMethodSetting } from "@/db/schema";
import type { ContactInfo } from "@/lib/settings";

export default function AdminSettings() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [hours, setHours] = useState<{ days: string; hours: string }[]>([]);
  const [methods, setMethods] = useState<PaymentMethodSetting[]>([]);
  const [contact, setContact] = useState<ContactInfo>({ phone: "", email: "", address: "", facebook: "", instagram: "", telegram: "", youtube: "" });
  const [blocked, setBlocked] = useState<string[]>([]);
  const [newBlocked, setNewBlocked] = useState("");
  const [capacity, setCapacity] = useState(3);
  const [cancelHours, setCancelHours] = useState(48);
  const [freeThreshold, setFreeThreshold] = useState(3000);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        setAreas(s.deliveryAreas ?? []);
        setHours(s.workingHours ?? []);
        setMethods(s.paymentMethods ?? []);
        setContact(s.contact ?? contact);
        setBlocked(s.bookingBlockedDates ?? []);
        setCapacity(s.bookingCapacityPerDay ?? 3);
        setCancelHours(s.cancellationHours ?? 48);
        setFreeThreshold(s.freeDeliveryThreshold ?? 3000);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (key: string, value: unknown, label: string) => {
    const res = await fetch("/api/settings", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    if (res.ok) toast(`${label} saved.`);
    else toast("Save failed", "error");
  };

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Business Settings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Delivery, payments, availability and contact details</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold"><Truck className="h-5 w-5 text-[var(--gold)]" /> Delivery areas & fees</h2>
          <div className="space-y-2">
            {areas.map((a, i) => (
              <div key={i} className="flex gap-2">
                <input value={a.name} onChange={(e) => setAreas(areas.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className="input flex-1" placeholder="Area name" />
                <input type="number" min={0} value={a.fee} onChange={(e) => setAreas(areas.map((x, j) => j === i ? { ...x, fee: Number(e.target.value) } : x))} className="input w-28" placeholder="Fee" />
                <button onClick={() => setAreas(areas.filter((_, j) => j !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label="Remove area"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={() => setAreas([...areas, { name: "", fee: 0 }])} className="btn-outline !py-2 text-xs"><Plus className="h-3.5 w-3.5" /> Add area</button>
            <button onClick={() => save("deliveryAreas", areas.filter((a) => a.name.trim()), "Delivery areas")} className="btn-primary !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save</button>
          </div>
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <Field label="Free delivery threshold (ETB)" hint="Orders at or above this subtotal get free delivery">
              <div className="flex gap-2">
                <input type="number" min={0} value={freeThreshold} onChange={(e) => setFreeThreshold(Number(e.target.value))} className="input" />
                <button onClick={() => save("freeDeliveryThreshold", freeThreshold, "Threshold")} className="btn-outline shrink-0 !px-4">Save</button>
              </div>
            </Field>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold"><CreditCard className="h-5 w-5 text-[var(--gold)]" /> Payment methods</h2>
          <div className="space-y-3">
            {methods.map((m, i) => (
              <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3">
                <div>
                  <p className="text-sm font-bold">{m.name}{m.nameAm && <span className="ml-2 text-xs font-medium text-[var(--muted)]">{m.nameAm}</span>}</p>
                  <p className="text-xs text-[var(--muted)]">{m.enabled ? "Available at checkout" : m.note ?? "Disabled"}</p>
                </div>
                <button
                  onClick={() => setMethods(methods.map((x, j) => j === i ? { ...x, enabled: !x.enabled } : x))}
                  className={cx("relative h-6 w-11 shrink-0 rounded-full transition-colors", m.enabled ? "bg-[var(--green)]" : "bg-[var(--line)]")}
                  aria-label={`Toggle ${m.name}`}
                >
                  <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", m.enabled ? "left-[22px]" : "left-0.5")} />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--muted)]">Enable telebirr / CBE Birr here once merchant integration credentials are configured.</p>
          <button onClick={() => save("paymentMethods", methods, "Payment methods")} className="btn-primary mt-4 !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save methods</button>
        </div>

        <div className="card p-6">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold"><CalendarX className="h-5 w-5 text-[var(--gold)]" /> Booking availability</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Ceremonies per day" hint="Maximum simultaneous bookings">
              <input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="input" />
            </Field>
            <Field label="Cancellation window (hours)" hint="Free cancellation before event">
              <input type="number" min={0} value={cancelHours} onChange={(e) => setCancelHours(Number(e.target.value))} className="input" />
            </Field>
          </div>
          <button onClick={async () => { await save("bookingCapacityPerDay", capacity, "Capacity"); await save("cancellationHours", cancelHours, "Cancellation policy"); }} className="btn-outline mt-3 !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save policy</button>
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <p className="label">Blocked dates (fully unavailable)</p>
            <div className="flex gap-2">
              <input type="date" value={newBlocked} onChange={(e) => setNewBlocked(e.target.value)} className="input" />
              <button
                onClick={() => { if (newBlocked && !blocked.includes(newBlocked)) setBlocked([...blocked, newBlocked].sort()); setNewBlocked(""); }}
                className="btn-outline shrink-0 !px-4"
              ><Plus className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {blocked.map((d) => (
                <span key={d} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-3 py-1.5 text-xs font-bold">
                  {d}
                  <button onClick={() => setBlocked(blocked.filter((x) => x !== d))} aria-label={`Remove ${d}`}><Trash2 className="h-3 w-3 text-[var(--muted)] hover:text-red-500" /></button>
                </span>
              ))}
              {blocked.length === 0 && <p className="text-xs text-[var(--muted)]">No blocked dates.</p>}
            </div>
            <button onClick={() => save("bookingBlockedDates", blocked, "Blocked dates")} className="btn-primary mt-4 !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save blocked dates</button>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold"><Clock className="h-5 w-5 text-[var(--gold)]" /> Working hours</h2>
          <div className="space-y-2">
            {hours.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input value={h.days} onChange={(e) => setHours(hours.map((x, j) => j === i ? { ...x, days: e.target.value } : x))} className="input flex-1" placeholder="Days" />
                <input value={h.hours} onChange={(e) => setHours(hours.map((x, j) => j === i ? { ...x, hours: e.target.value } : x))} className="input flex-1" placeholder="Hours" />
                <button onClick={() => setHours(hours.filter((_, j) => j !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label="Remove row"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setHours([...hours, { days: "", hours: "" }])} className="btn-outline !py-2 text-xs"><Plus className="h-3.5 w-3.5" /> Add row</button>
            <button onClick={() => save("workingHours", hours.filter((h) => h.days.trim()), "Working hours")} className="btn-primary !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save</button>
          </div>
        </div>

        <div className="card p-6 xl:col-span-2">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold"><Phone className="h-5 w-5 text-[var(--gold)]" /> Contact & social links</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Phone"><input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="input" /></Field>
            <Field label="Email"><input value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="input" /></Field>
            <Field label="Address"><input value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} className="input" /></Field>
            <Field label="Facebook URL"><input value={contact.facebook} onChange={(e) => setContact({ ...contact, facebook: e.target.value })} className="input" /></Field>
            <Field label="Instagram URL"><input value={contact.instagram} onChange={(e) => setContact({ ...contact, instagram: e.target.value })} className="input" /></Field>
            <Field label="Telegram URL"><input value={contact.telegram} onChange={(e) => setContact({ ...contact, telegram: e.target.value })} className="input" /></Field>
          </div>
          <button onClick={() => save("contact", contact, "Contact info")} className="btn-primary mt-4 !py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save contact</button>
        </div>
      </div>
      <p className="flex items-center gap-2 text-xs text-[var(--muted)]"><Gauge className="h-4 w-4" /> Changes apply immediately to the customer website, checkout and booking flow.</p>
    </div>
  );
}