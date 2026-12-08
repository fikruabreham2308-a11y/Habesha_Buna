"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Banknote, ShoppingBag, CalendarHeart, Users, Clock, CheckCircle2, TrendingUp,
} from "lucide-react";
import { etb, cx, fmtDateTime, ORDER_STATUSES, BOOKING_STATUSES } from "@/lib/format";
import { Spinner, StatusBadge } from "@/components/ui";
import { BarChart, ProgressRow } from "@/components/admin/charts";
import type { Stats } from "@/lib/types";

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [period, setPeriod] = useState<"daily" | "monthly" | "yearly">("daily");
  useEffect(() => {
    fetch("/api/admin/stats").then((r) => r.json()).then(setStats).catch(() => {});
  }, []);
  if (!stats) return <Spinner className="py-32" />;
  const t = stats.totals;
  const cards = [
    { icon: Banknote, label: "Total revenue", value: etb(t.revenue), accent: true },
    { icon: ShoppingBag, label: "Coffee orders", value: t.orders },
    { icon: CalendarHeart, label: "Ceremony bookings", value: t.bookings },
    { icon: Users, label: "Active customers", value: `${t.activeCustomers}/${t.customers}` },
  ];
  const series = period === "daily" ? stats.daily : period === "monthly" ? stats.monthly : stats.yearly;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Business overview — ceremonies and coffee, one household.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cx("card p-5", c.accent && "!border-[var(--gold)]/50 bg-gradient-to-br from-[var(--gold-soft)]/70 to-transparent")}>
            <c.icon className="h-5 w-5 text-[var(--gold)]" />
            <p className="font-display mt-3 text-2xl font-bold">{c.value}</p>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/admin/payments" className="card card-hover flex items-center gap-4 !border-green-300/50 p-5 dark:!border-green-500/25">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-bold">{etb(t.collected)}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Collected payments · {t.paidCount} paid
            </p>
          </div>
          <span className="shrink-0 text-xs font-bold text-[var(--gold)]">View →</span>
        </Link>
        <Link href="/admin/payments" className="card card-hover flex items-center gap-4 !border-amber-300/60 p-5 dark:!border-amber-500/25">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-bold">{etb(t.outstanding)}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Awaiting payment · {t.pendingCount} unpaid
            </p>
          </div>
          <span className="shrink-0 text-xs font-bold text-[var(--gold)]">Collect →</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Clock, label: "Pending orders", value: t.pendingOrders, href: "/admin/orders" },
          { icon: Clock, label: "Pending bookings", value: t.pendingBookings, href: "/admin/bookings" },
          { icon: CheckCircle2, label: "Delivered orders", value: t.completedOrders, href: "/admin/orders" },
          { icon: CheckCircle2, label: "Completed ceremonies", value: t.completedBookings, href: "/admin/bookings" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="card card-hover flex items-center gap-3 p-4">
            <s.icon className="h-5 w-5 shrink-0 text-[var(--coffee)] dark:text-[var(--gold)]" />
            <div>
              <p className="text-lg font-bold leading-none">{s.value}</p>
              <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">{s.label}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="card p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <TrendingUp className="h-5 w-5 text-[var(--gold)]" /> Revenue
          </h2>
          <div className="flex gap-1 rounded-full bg-[var(--bg2)] p-1">
            {(["daily", "monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cx(
                  "rounded-full px-4 py-1.5 text-xs font-bold capitalize",
                  period === p ? "bg-[var(--gold)] text-[#241a0e]" : "text-[var(--muted)]",
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <BarChart data={series} height={200} />
        <p className="mt-3 text-xs text-[var(--muted)]">
          {period === "daily" ? "Last 14 days" : period === "monthly" ? "Last 12 months" : "By year"} · orders + ceremony bookings, excluding cancellations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display mb-5 text-lg font-bold">Most popular products</h2>
          <div className="space-y-4">
            {stats.topProducts.map((p) => (
              <ProgressRow key={p.name} label={p.name} value={p.qty} max={stats.topProducts[0]?.qty ?? 1} suffix={`${p.qty} sold · ${etb(p.revenue)}`} />
            ))}
            {stats.topProducts.length === 0 && <p className="text-sm text-[var(--muted)]">No sales yet.</p>}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-display mb-5 text-lg font-bold">Most popular ceremony packages</h2>
          <div className="space-y-4">
            {stats.topPackages.map((p) => (
              <ProgressRow key={p.name} label={p.name} value={p.qty} max={stats.topPackages[0]?.qty ?? 1} suffix={`${p.qty} booked · ${etb(p.revenue)}`} />
            ))}
            {stats.topPackages.length === 0 && <p className="text-sm text-[var(--muted)]">No bookings yet.</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-display mb-4 text-lg font-bold">Recent activity</h2>
          <div className="divide-y divide-[var(--line)]">
            {stats.recent.map((r) => (
              <div key={`${r.kind}-${r.ref}`} className="flex flex-wrap items-center gap-3 py-3">
                <span className={cx("grid h-9 w-9 place-items-center rounded-full", r.kind === "order" ? "bg-[var(--bg2)]" : "bg-[var(--gold-soft)]")}>
                  {r.kind === "order" ? <ShoppingBag className="h-4 w-4 text-[var(--coffee)]" /> : <CalendarHeart className="h-4 w-4 text-[var(--gold)]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{r.ref} · {r.name}</p>
                  <p className="text-xs text-[var(--muted)]">{fmtDateTime(r.at)}</p>
                </div>
                <StatusBadge status={r.status} map={r.kind === "order" ? ORDER_STATUSES : BOOKING_STATUSES} />
                <p className="text-sm font-bold">{etb(r.amount)}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-display mb-4 text-lg font-bold">Customer growth</h2>
            <BarChart data={stats.growth.map((g) => ({ label: g.label.slice(5), value: g.value }))} height={100} money={false} />
            <p className="mt-2 text-xs text-[var(--muted)]">New registrations per month</p>
          </div>
          <div className="card p-6">
            <h2 className="font-display mb-3 text-lg font-bold">Order status mix</h2>
            <div className="flex flex-wrap gap-2">
              {stats.orderStatusCounts.map((s) => (
                <span key={s.status} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-3 py-1.5 text-xs font-bold">
                  {ORDER_STATUSES[s.status]?.label ?? s.status}
                  <span className="text-[var(--gold)]">{s.count}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}