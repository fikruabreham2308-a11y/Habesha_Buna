"use client";
import { useEffect, useState } from "react";
import { Search, ChevronDown, ChevronUp, Users, ShieldOff, ShieldCheck } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx, fmtDate, fmtDateTime, ORDER_STATUSES, BOOKING_STATUSES } from "@/lib/format";
import { Spinner, StatusBadge, EmptyState } from "@/components/ui";
import type { CustomerRow, Order, Booking } from "@/lib/types";

export default function AdminCustomers() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const load = () => {
    fetch("/api/admin/customers")
      .then((r) => r.json())
      .then((d) => setCustomers(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  useEffect(() => {
    Promise.all([
      fetch("/api/orders").then((r) => r.json()),
      fetch("/api/bookings").then((r) => r.json()),
    ]).then(([os, bs]) => {
      setOrders(Array.isArray(os) ? os : []);
      setBookings(Array.isArray(bs) ? bs : []);
    }).catch(() => {});
  }, []);

  const toggleActive = async (c: CustomerRow) => {
    const res = await fetch(`/api/admin/customers?id=${c.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !c.active }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast(c.active ? "Account deactivated." : "Account activated."); load(); }
  };

  const filtered = customers.filter((c) =>
    !q || c.name.toLowerCase().includes(q.toLowerCase()) ||
      c.email.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q),
  );

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Customers</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{customers.length} registered customers · view history and manage access</p>
      </div>
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone…" className="input !pl-10" />
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div key={c.id} className="card overflow-hidden">
              <button onClick={() => setOpenId(openId === c.id ? null : c.id)} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
                <span className="font-display grid h-10 w-10 place-items-center rounded-full bg-[var(--espresso)] text-sm font-bold text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
                  {c.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{c.name} {!c.active && <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:bg-red-500/15 dark:text-red-300">Deactivated</span>}</p>
                  <p className="text-xs text-[var(--muted)]">{c.email} · {c.phone || "no phone"} · joined {fmtDate(c.createdAt)}</p>
                </div>
                <p className="text-xs font-semibold text-[var(--muted)]">{c.orderCount} orders · {c.bookingCount} bookings</p>
                <p className="text-sm font-bold text-[var(--gold)]">{etb(Number(c.spent))}</p>
                {openId === c.id ? <ChevronUp className="h-4 w-4 text-[var(--muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--muted)]" />}
              </button>
              {openId === c.id && (
                <div className="grid gap-5 border-t border-[var(--line)] p-5 lg:grid-cols-2">
                  <div>
                    <p className="label">Order history</p>
                    <div className="space-y-2">
                      {orders.filter((o) => o.userId === c.id).slice(0, 6).map((o) => (
                        <div key={o.id} className="flex items-center gap-2 text-[13px]">
                          <span className="font-bold">{o.ref}</span>
                          <span className="text-xs text-[var(--muted)]">{fmtDateTime(o.createdAt)}</span>
                          <span className="ml-auto"><StatusBadge status={o.status} map={ORDER_STATUSES} /></span>
                          <span className="font-bold">{etb(o.total)}</span>
                        </div>
                      ))}
                      {orders.filter((o) => o.userId === c.id).length === 0 && <p className="text-xs text-[var(--muted)]">No orders.</p>}
                    </div>
                  </div>
                  <div>
                    <p className="label">Booking history</p>
                    <div className="space-y-2">
                      {bookings.filter((b) => b.userId === c.id).slice(0, 6).map((b) => (
                        <div key={b.id} className="flex items-center gap-2 text-[13px]">
                          <span className="font-bold">{b.ref}</span>
                          <span className="truncate text-xs text-[var(--muted)]">{b.packageName}</span>
                          <span className="ml-auto"><StatusBadge status={b.status} map={BOOKING_STATUSES} /></span>
                          <span className="font-bold">{etb(b.totalPrice)}</span>
                        </div>
                      ))}
                      {bookings.filter((b) => b.userId === c.id).length === 0 && <p className="text-xs text-[var(--muted)]">No bookings.</p>}
                    </div>
                    <button
                      onClick={() => toggleActive(c)}
                      className={cx("btn-outline mt-5 w-full !py-2.5 text-xs", c.active ? "!border-red-300 !text-red-500" : "!border-green-400 !text-green-600")}
                    >
                      {c.active ? <><ShieldOff className="h-4 w-4" /> Deactivate account</> : <><ShieldCheck className="h-4 w-4" /> Activate account</>}
                    </button>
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