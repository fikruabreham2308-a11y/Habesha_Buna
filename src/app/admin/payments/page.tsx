"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search, Wallet, CheckCircle2, Clock, Undo2, ShoppingBag, CalendarHeart, HandCoins,
} from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx, fmtDateTime } from "@/lib/format";
import { Spinner, EmptyState } from "@/components/ui";

type PaymentRow = {
  id: string;
  kind: "order" | "booking";
  ref: string;
  customer: string;
  parentStatus: string;
  amount: number;
  method: string;
  status: string;
  reference: string;
  createdAt: string;
  orderId: string | null;
  bookingId: string | null;
};

const PAY_CLS: Record<string, string> = {
  paid: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  refunded: "bg-gray-200 text-gray-600 dark:bg-gray-500/15 dark:text-gray-300",
};

export default function AdminPayments() {
  const { toast } = useToast();
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    fetch("/api/admin/payments")
      .then((r) => r.json())
      .then((d) => setRows(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const active = rows.filter((r) => r.parentStatus !== "cancelled");
  const collected = active.filter((r) => r.status === "paid").reduce((s, r) => s + r.amount, 0);
  const outstanding = active.filter((r) => r.status === "pending").reduce((s, r) => s + r.amount, 0);
  const refunded = rows.filter((r) => r.status === "refunded").reduce((s, r) => s + r.amount, 0);

  const recordPayment = async (r: PaymentRow) => {
    const url = r.orderId ? `/api/orders/${r.orderId}` : `/api/bookings/${r.bookingId}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentStatus: "paid" }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast(`Payment recorded for ${r.ref}.`); load(); }
  };

  const filtered = rows.filter((r) =>
    (status === "all" || r.status === status) &&
    (kind === "all" || r.kind === kind) &&
    (!q || r.ref.toLowerCase().includes(q.toLowerCase()) ||
      r.customer.toLowerCase().includes(q.toLowerCase()) ||
      r.reference.toLowerCase().includes(q.toLowerCase())),
  );

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Payments</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Every order & ceremony payment — see exactly who has paid and who hasn&apos;t
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card !border-green-300/50 p-5 dark:!border-green-500/25">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <p className="font-display mt-3 text-2xl font-bold">{etb(collected)}</p>
          <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Collected · {active.filter((r) => r.status === "paid").length} paid
          </p>
        </div>
        <div className="card !border-amber-300/60 p-5 dark:!border-amber-500/25">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock className="h-5 w-5" />
          </span>
          <p className="font-display mt-3 text-2xl font-bold">{etb(outstanding)}</p>
          <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Awaiting payment · {active.filter((r) => r.status === "pending").length} unpaid
          </p>
        </div>
        <div className="card p-5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--bg2)] text-[var(--muted)]">
            <Undo2 className="h-5 w-5" />
          </span>
          <p className="font-display mt-3 text-2xl font-bold">{etb(refunded)}</p>
          <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Refunded · {rows.filter((r) => r.status === "refunded").length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-1 rounded-full bg-[var(--bg2)] p-1">
          {["all", "paid", "pending", "refunded"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={cx(
                "rounded-full px-4 py-1.5 text-xs font-bold capitalize",
                status === s ? "bg-[var(--gold)] text-[#241a0e]" : "text-[var(--muted)]",
              )}
            >
              {s === "pending" ? "Unpaid" : s}
            </button>
          ))}
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="input lg:w-48">
          <option value="all">Orders & bookings</option>
          <option value="order">Coffee orders only</option>
          <option value="booking">Ceremony bookings only</option>
        </select>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, customer, payment reference…" className="input !pl-10" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Wallet} title="No payments match" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--bg2)]/50">
                  <td className="px-4 py-3">
                    <Link
                      href={r.kind === "order" ? "/admin/orders" : "/admin/bookings"}
                      className="font-mono text-[13px] font-bold text-[var(--gold)] hover:underline"
                    >
                      {r.ref}
                    </Link>
                    {r.parentStatus === "cancelled" && (
                      <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:bg-red-500/15 dark:text-red-300">
                        Cancelled
                      </span>
                    )}
                    {r.reference && <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">{r.reference}</p>}
                  </td>
                  <td className="px-4 py-3 font-semibold">{r.customer}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
                      {r.kind === "order"
                        ? <><ShoppingBag className="h-3.5 w-3.5 text-[var(--coffee)]" /> Order</>
                        : <><CalendarHeart className="h-3.5 w-3.5 text-[var(--gold)]" /> Ceremony</>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold uppercase">{r.method}</td>
                  <td className="px-4 py-3 font-bold">{etb(r.amount)}</td>
                  <td className="px-4 py-3">
                    <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold capitalize", PAY_CLS[r.status] ?? PAY_CLS.pending)}>
                      {r.status === "pending" ? "Unpaid" : r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--muted)]">{fmtDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {r.status === "pending" && r.parentStatus !== "cancelled" ? (
                      <button onClick={() => recordPayment(r)} className="btn-gold !px-3.5 !py-1.5 text-xs">
                        <HandCoins className="h-3.5 w-3.5" /> Record payment
                      </button>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[var(--muted)]">
        Online telebirr payments are marked paid automatically. Use &quot;Record payment&quot;
        when a customer pays cash or by bank transfer. Refunds are handled by cancelling the order/booking.
      </p>
    </div>
  );
}