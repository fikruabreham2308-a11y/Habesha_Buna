"use client";
import { useCallback, useEffect, useState } from "react";
import { Search, ChevronDown, ChevronUp, ShoppingBag, Truck } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, fmtDateTime, ORDER_STATUSES, paymentLabel } from "@/lib/format";
import { variationText } from "@/lib/cart";
import { Img, Spinner, StatusBadge, EmptyState } from "@/components/ui";
import type { Order } from "@/lib/types";

export default function AdminOrders() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [courier, setCourier] = useState("");

  const load = useCallback(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Update failed", "error");
    else { toast("Order updated."); load(); }
  };

  const filtered = orders.filter((o) =>
    (status === "all" || o.status === status) &&
    (!q || o.ref.toLowerCase().includes(q.toLowerCase()) ||
      o.customerName.toLowerCase().includes(q.toLowerCase()) ||
      o.phone.includes(q)),
  );

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Orders</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{orders.length} total · update statuses, payments and delivery</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, customer, phone…" className="input !pl-10" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-56">
          <option value="all">All statuses</option>
          {Object.entries(ORDER_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders match" />
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <div key={o.id} className="card overflow-hidden">
              <button onClick={() => { setOpenId(openId === o.id ? null : o.id); setCourier(o.courier); }} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{o.ref} · {o.customerName}</p>
                  <p className="text-xs text-[var(--muted)]">{fmtDateTime(o.createdAt)} · {o.area} · {o.items.length} items</p>
                </div>
                <StatusBadge status={o.status} map={ORDER_STATUSES} />
                <span className="rounded-full bg-[var(--bg2)] px-2.5 py-1 text-[11px] font-bold">{paymentLabel(o.paymentStatus)}</span>
                <p className="text-sm font-bold">{etb(o.total)}</p>
                {openId === o.id ? <ChevronUp className="h-4 w-4 text-[var(--muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--muted)]" />}
              </button>
              {openId === o.id && (
                <div className="grid gap-5 border-t border-[var(--line)] p-5 lg:grid-cols-2">
                  <div>
                    <p className="label">Items</p>
                    <div className="space-y-2.5">
                      {o.items.map((i) => (
                        <div key={i.id} className="flex items-center gap-3">
                          <Img src={i.image} alt={i.name} className="h-10 w-10 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold">{i.name}</p>
                            <p className="text-xs text-[var(--muted)]">{variationText(i.variation)} × {i.quantity}</p>
                          </div>
                          <p className="text-[13px] font-bold">{etb(i.unitPrice * i.quantity)}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-xl bg-[var(--bg2)] p-3.5 text-[13px]">
                      <p><strong>Customer:</strong> {o.customerName} · {o.email} · {o.phone}</p>
                      <p className="mt-1"><strong>Address:</strong> {o.addressDetails}, {o.area}</p>
                      {o.notes && <p className="mt-1"><strong>Notes:</strong> {o.notes}</p>}
                      <p className="mt-1"><strong>Totals:</strong> {etb(o.subtotal)} + {etb(o.deliveryFee)} delivery{o.discount > 0 && ` − ${etb(o.discount)} (${o.promoCode})`} = <strong>{etb(o.total)}</strong></p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="label">Order status</p>
                      <select value={o.status} onChange={(e) => patch(o.id, { status: e.target.value })} className="input">
                        {Object.entries(ORDER_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="label">Payment status ({o.paymentMethod.toUpperCase()})</p>
                      <select value={o.paymentStatus} onChange={(e) => patch(o.id, { paymentStatus: e.target.value })} className="input">
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>
                    <div>
                      <p className="label">Delivery courier</p>
                      <div className="flex gap-2">
                        <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier name" className="input" />
                        <button onClick={() => patch(o.id, { courier })} className="btn-outline shrink-0 !px-4"><Truck className="h-4 w-4" /> Assign</button>
                      </div>
                    </div>
                    {!["cancelled", "delivered"].includes(o.status) && (
                      <button onClick={() => patch(o.id, { action: "cancel" })} className="btn-outline w-full !border-red-300 !text-red-500 hover:!border-red-500">
                        Cancel & restock
                      </button>
                    )}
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