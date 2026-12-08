"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User, Package, CalendarHeart, MapPin, Heart, LogOut, Plus, Trash2,
  ChevronDown, ChevronUp, CheckCircle2, XCircle, Star, ShoppingBag, Pencil,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFavorites, variationText } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import {
  etb, cx, fmtDate, fmtDateTime, ORDER_FLOW, ORDER_STATUSES, BOOKING_FLOW,
  BOOKING_STATUSES, eventTypeLabel, paymentLabel,
} from "@/lib/format";
import {
  Img, Spinner, EmptyState, StatusBadge, Modal, Field, PatternDivider,
} from "@/components/ui";
import { ProductCard } from "@/components/cards";
import { PayNowButton } from "@/components/payment-modal";
import type { Order, Booking, Address, ProductWithMeta } from "@/lib/types";
import type { DeliveryArea } from "@/db/schema";

function Timeline({ flow, current, labels }: { flow: readonly string[]; current: string; labels: Record<string, { label: string }> }) {
  if (current === "cancelled") {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 dark:bg-red-500/10">
        <XCircle className="h-4 w-4" /> Cancelled
      </p>
    );
  }
  const idx = flow.indexOf(current);
  return (
    <div className="flex flex-wrap items-center gap-y-2">
      {flow.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className="flex flex-col items-center">
            <span
              className={cx(
                "grid h-6 w-6 place-items-center rounded-full border-2 text-[10px] font-bold",
                i <= idx ? "border-[var(--gold)] bg-[var(--gold)] text-[#241a0e]" : "border-[var(--line)] text-[var(--muted)]",
              )}
            >
              {i < idx ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cx("mt-1 max-w-16 text-center text-[9px] font-bold leading-tight", i <= idx ? "text-[var(--ink)]" : "text-[var(--muted)]")}>
              {labels[s]?.label ?? s}
            </span>
          </div>
          {i < flow.length - 1 && <span className={cx("mx-1 mb-4 h-0.5 w-4 sm:w-7", i < idx ? "bg-[var(--gold)]" : "bg-[var(--line)]")} />}
        </div>
      ))}
    </div>
  );
}

function OrdersTab() {
  const { t } = useLocale();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const load = useCallback(() => {
    fetch("/api/orders?mine=1")
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);
  const cancel = async (id: string) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Order cancelled."); load(); }
  };
  if (loading) return <Spinner />;
  if (!orders.length)
    return <EmptyState icon={Package} title="No orders yet" action={<Link href="/shop" className="btn-primary mt-2">{t("browseProducts")}</Link>} />;
  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <div key={o.id} className="card overflow-hidden">
          <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="flex w-full flex-wrap items-center gap-3 p-5 text-left">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[15px] font-bold">{o.ref}</p>
              <p className="text-xs text-[var(--muted)]">{fmtDateTime(o.createdAt)} · {o.items.length} items · {o.area}</p>
            </div>
            <StatusBadge status={o.status} map={ORDER_STATUSES} />
            <p className="text-[15px] font-bold">{etb(o.total)}</p>
            {openId === o.id ? <ChevronUp className="h-4 w-4 text-[var(--muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--muted)]" />}
          </button>
          {openId === o.id && (
            <div className="space-y-5 border-t border-[var(--line)] p-5">
              <Timeline flow={ORDER_FLOW} current={o.status} labels={ORDER_STATUSES} />
              <div className="space-y-2.5">
                {o.items.map((i) => (
                  <div key={i.id} className="flex items-center gap-3">
                    <Img src={i.image} alt={i.name} className="h-11 w-11 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{i.name}</p>
                      <p className="text-xs text-[var(--muted)]">{variationText(i.variation)} × {i.quantity}</p>
                    </div>
                    <p className="text-sm font-bold">{etb(i.unitPrice * i.quantity)}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 text-[13px] sm:grid-cols-2">
                <p><span className="font-bold">Deliver to:</span> {o.customerName}, {o.addressDetails}, {o.area} · {o.phone}</p>
                <p><span className="font-bold">Payment:</span> {o.paymentMethod.toUpperCase()} · {paymentLabel(o.paymentStatus)}{o.courier && <> · Courier: {o.courier}</>}</p>
                {o.notes && <p className="sm:col-span-2"><span className="font-bold">Notes:</span> {o.notes}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-sm">
                <p className="text-[var(--muted)]">
                  {t("subtotal")} {etb(o.subtotal)} + {t("deliveryFee")} {etb(o.deliveryFee)}
                  {o.discount > 0 && <> − {etb(o.discount)}</>} = <strong className="text-[var(--ink)]">{etb(o.total)}</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  {o.paymentStatus === "pending" && o.paymentMethod !== "cod" && o.status !== "cancelled" && (
                    <PayNowButton small orderId={o.id} amount={o.total} method={o.paymentMethod} onPaid={load} />
                  )}
                  {["pending", "confirmed"].includes(o.status) && (
                    <button onClick={() => cancel(o.id)} className="btn-outline !border-red-300 !py-2 text-xs !text-red-500 hover:!border-red-500">
                      {t("cancelOrder")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function BookingsTab() {
  const { t } = useLocale();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const load = useCallback(() => {
    fetch("/api/bookings?mine=1")
      .then((r) => r.json())
      .then((d) => setBookings(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);
  const cancel = async (id: string) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Booking cancelled."); load(); }
  };
  if (loading) return <Spinner />;
  if (!bookings.length)
    return <EmptyState icon={CalendarHeart} title="No ceremony bookings yet" action={<Link href="/ceremony" className="btn-primary mt-2">{t("bookCeremony")}</Link>} />;
  return (
    <div className="space-y-4">
      {bookings.map((b) => (
        <div key={b.id} className="card overflow-hidden">
          <button onClick={() => setOpenId(openId === b.id ? null : b.id)} className="flex w-full flex-wrap items-center gap-3 p-5 text-left">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[15px] font-bold">{b.packageName}</p>
              <p className="text-xs text-[var(--muted)]">{b.ref} · {fmtDate(b.eventDate)} at {b.eventTime} · {b.guests} {t("guests")}</p>
            </div>
            <StatusBadge status={b.status} map={BOOKING_STATUSES} />
            <p className="text-[15px] font-bold">{etb(b.totalPrice)}</p>
            {openId === b.id ? <ChevronUp className="h-4 w-4 text-[var(--muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--muted)]" />}
          </button>
          {openId === b.id && (
            <div className="space-y-5 border-t border-[var(--line)] p-5">
              <Timeline flow={BOOKING_FLOW} current={b.status} labels={BOOKING_STATUSES} />
              <div className="grid gap-3 text-[13px] sm:grid-cols-2">
                <p><span className="font-bold">Event:</span> {eventTypeLabel(b.eventType)}</p>
                <p><span className="font-bold">{t("location")}:</span> {b.location}</p>
                <p><span className="font-bold">Payment:</span> {paymentLabel(b.paymentStatus)} ({b.paymentMethod.toUpperCase()})</p>
                <p><span className="font-bold">Attendant:</span> {b.attendant || "To be assigned"}</p>
                {b.addons.length > 0 && (
                  <p className="sm:col-span-2"><span className="font-bold">Add-ons:</span> {b.addons.map((a) => `${a.name} (${etb(a.price)})`).join(", ")}</p>
                )}
                {b.specialInstructions && <p className="sm:col-span-2"><span className="font-bold">Instructions:</span> {b.specialInstructions}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-sm">
                <p className="text-[var(--muted)]">
                  Base {etb(b.basePrice)} + guests {etb(b.extrasTotal)} + add-ons {etb(b.addonsTotal)} = <strong className="text-[var(--ink)]">{etb(b.totalPrice)}</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  {b.paymentStatus === "pending" && b.paymentMethod !== "cod" && b.status !== "cancelled" && (
                    <PayNowButton small bookingId={b.id} amount={b.totalPrice} method={b.paymentMethod} onPaid={load} />
                  )}
                  {["pending", "confirmed"].includes(b.status) && (
                    <button onClick={() => cancel(b.id)} className="btn-outline !border-red-300 !py-2 text-xs !text-red-500 hover:!border-red-500">
                      {t("cancelBooking")}
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-[var(--muted)]">{t("bookingPolicy")}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function AddressesTab() {
  const { t } = useLocale();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState({ label: "Home", recipient: "", phone: "", area: "", details: "", isDefault: false });
  const load = useCallback(() => {
    fetch("/api/addresses").then((r) => r.json()).then((d) => setAddresses(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    load();
    fetch("/api/settings").then((r) => r.json()).then((s) => setAreas(s.deliveryAreas ?? [])).catch(() => {});
  }, [load]);
  const open = (a?: Address) => {
    setEditing(a ?? null);
    setForm(a ? { label: a.label, recipient: a.recipient, phone: a.phone, area: a.area, details: a.details, isDefault: a.isDefault } : { label: "Home", recipient: "", phone: "", area: areas[0]?.name ?? "", details: "", isDefault: false });
    setModal(true);
  };
  const save = async () => {
    const url = editing ? `/api/addresses?id=${editing.id}` : "/api/addresses";
    const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Address saved."); setModal(false); load(); }
  };
  const del = async (id: string) => {
    await fetch(`/api/addresses?id=${id}`, { method: "DELETE" });
    toast("Address removed.");
    load();
  };
  if (loading) return <Spinner />;
  return (
    <div>
      <button onClick={() => open()} className="btn-primary mb-5"><Plus className="h-4 w-4" /> {t("addAddress")}</button>
      {addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" sub="Save delivery addresses for faster checkout." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="font-display flex items-center gap-2 text-[15px] font-bold">
                  <MapPin className="h-4 w-4 text-[var(--gold)]" /> {a.label}
                  {a.isDefault && <span className="rounded-full bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--gold)]">Default</span>}
                </p>
                <div className="flex gap-1">
                  <button onClick={() => open(a)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]" aria-label={t("edit")}><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => del(a.id)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label={t("delete")}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="mt-2 text-sm font-semibold">{a.recipient} · {a.phone}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{a.details}, {a.area}</p>
            </div>
          ))}
        </div>
      )}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? t("edit") : t("addAddress")}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Label"><input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="input" /></Field>
            <Field label="Area">
              <select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="input">
                {areas.map((a) => <option key={a.name}>{a.name}</option>)}
              </select>
            </Field>
            <Field label={t("name")}><input value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} className="input" /></Field>
            <Field label={t("phone")}><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" /></Field>
          </div>
          <Field label={t("address")}><input value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className="input" /></Field>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Set as default
          </label>
          <button onClick={save} className="btn-primary w-full">{t("save")}</button>
        </div>
      </Modal>
    </div>
  );
}

function FavoritesTab() {
  const { favorites } = useFavorites();
  const { t } = useLocale();
  const [products, setProducts] = useState<ProductWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(Array.isArray(d) ? d.filter((p: ProductWithMeta) => favorites.includes(p.id)) : []))
      .finally(() => setLoading(false));
  }, [favorites]);
  if (loading) return <Spinner />;
  if (!products.length)
    return <EmptyState icon={Heart} title="No favorites yet" sub="Tap the heart on any product to save it here." action={<Link href="/shop" className="btn-primary mt-2">{t("browseProducts")}</Link>} />;
  return (
    <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3">
      {products.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}

function ProfileTab() {
  const { user, refresh } = useAuth();
  const { t } = useLocale();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const saveProfile = async () => {
    setBusy(true);
    const res = await fetch("/api/auth/update-profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, phone }) });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Profile updated."); refresh(); }
    setBusy(false);
  };
  const changePassword = async () => {
    setBusy(true);
    const res = await fetch("/api/auth/change-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current, next }) });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Password changed."); setCurrent(""); setNext(""); }
    setBusy(false);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4 p-6">
        <h3 className="font-display text-lg font-bold">{t("profile")}</h3>
        <Field label={t("name")}><input value={name} onChange={(e) => setName(e.target.value)} className="input" /></Field>
        <Field label={t("email")}><input value={user?.email ?? ""} disabled className="input opacity-60" /></Field>
        <Field label={t("phone")}><input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" /></Field>
        <button onClick={saveProfile} disabled={busy} className="btn-primary">{t("save")}</button>
      </div>
      <div className="card space-y-4 p-6">
        <h3 className="font-display text-lg font-bold">{t("resetPassword")}</h3>
        <Field label="Current password"><input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className="input" /></Field>
        <Field label="New password" hint="At least 8 characters"><input type="password" value={next} onChange={(e) => setNext(e.target.value)} className="input" /></Field>
        <button onClick={changePassword} disabled={busy || !current || next.length < 8} className="btn-outline">{t("save")}</button>
      </div>
    </div>
  );
}

function OverviewTab({ goTo }: { goTo: (tab: string) => void }) {
  const { user } = useAuth();
  const { t } = useLocale();
  const { favorites } = useFavorites();
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  useEffect(() => {
    fetch("/api/orders?mine=1").then((r) => r.json()).then((d) => setOrders(Array.isArray(d) ? d : [])).catch(() => {});
    fetch("/api/bookings?mine=1").then((r) => r.json()).then((d) => setBookings(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);
  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Package, label: t("myOrders"), value: orders.length, tab: "orders" },
          { icon: CalendarHeart, label: t("myBookings"), value: bookings.length, tab: "bookings" },
          { icon: Heart, label: t("favorites"), value: favorites.length, tab: "favorites" },
          { icon: Star, label: "Total spent", value: etb(spent), tab: "orders" },
        ].map((s) => (
          <button key={s.label} onClick={() => goTo(s.tab)} className="card card-hover p-5 text-left">
            <s.icon className="h-5 w-5 text-[var(--gold)]" />
            <p className="font-display mt-3 text-2xl font-bold">{s.value}</p>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{s.label}</p>
          </button>
        ))}
      </div>
      <div className="card p-6">
        <h3 className="font-display text-lg font-bold">Selam, {user?.name.split(" ")[0]}! ☕</h3>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Welcome to your account. Track your coffee deliveries and ceremony
          bookings, manage addresses, and keep your favorites close.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/shop" className="btn-primary"><ShoppingBag className="h-4 w-4" /> {t("orderCoffee")}</Link>
          <Link href="/ceremony" className="btn-outline"><CalendarHeart className="h-4 w-4" /> {t("bookCeremony")}</Link>
        </div>
      </div>
      {orders[0] && (
        <div className="card flex flex-wrap items-center gap-3 p-5">
          <Package className="h-5 w-5 text-[var(--gold)]" />
          <p className="flex-1 text-sm"><strong>{orders[0].ref}</strong> · {etb(orders[0].total)}</p>
          <StatusBadge status={orders[0].status} map={ORDER_STATUSES} />
          <button onClick={() => goTo("orders")} className="text-sm font-bold text-[var(--gold)] hover:underline">{t("trackOrder")}</button>
        </div>
      )}
    </div>
  );
}

function AccountInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { t } = useLocale();
  const [tab, setTab] = useState(sp.get("tab") ?? "overview");
  useEffect(() => {
    const wanted = sp.get("tab");
    if (wanted) setTab(wanted);
  }, [sp]);
  if (loading) return <Spinner className="py-32" />;
  if (!user) {
    return (
      <div className="container-x max-w-md py-24 text-center">
        <EmptyState
          icon={User}
          title={t("signIn")}
          sub="Sign in to view your orders, bookings and profile."
          action={
            <div className="mt-2 flex gap-3">
              <Link href="/login?next=%2Faccount" className="btn-primary">{t("signIn")}</Link>
              <Link href="/register?next=%2Faccount" className="btn-outline">{t("register")}</Link>
            </div>
          }
        />
      </div>
    );
  }
  const tabs = [
    { id: "overview", label: t("overview"), icon: User },
    { id: "orders", label: t("myOrders"), icon: Package },
    { id: "bookings", label: t("myBookings"), icon: CalendarHeart },
    { id: "addresses", label: t("myAddresses"), icon: MapPin },
    { id: "favorites", label: t("favorites"), icon: Heart },
    { id: "profile", label: t("profile"), icon: Pencil },
  ];
  const goTo = (id: string) => {
    setTab(id);
    router.replace(`/account?tab=${id}`, { scroll: false });
  };
  return (
    <div>
      <section className="relative overflow-hidden py-12">
        <Img src="/images/package-traditional.jpg" alt="Ethiopian coffee ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/90 via-[#1a0f08]/75 to-[#1a0f08]/50" />
        <div className="container-x relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="font-display grid h-16 w-16 place-items-center rounded-full border-2 border-[#d4af37] bg-[#d4af37] text-2xl font-bold text-[#241a0e] shadow-xl">
              {user.name.charAt(0)}
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#d4af37]">እንኳን ደህና መጡ · {t("account")}</p>
              <h1 className="font-display mt-1 text-2xl font-bold text-[#f7efe2] md:text-3xl">{user.name}</h1>
              <p className="text-sm text-[#e8dcc8]/80">{user.email}</p>
            </div>
          </div>
          <button onClick={async () => { await logout(); router.push("/"); }} className="btn-outline !border-[#f7efe2]/40 !py-2 text-xs !text-[#f7efe2] hover:!border-[#d4af37] hover:!text-[#d4af37]">
            <LogOut className="h-3.5 w-3.5" /> {t("logout")}
          </button>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>
      <div className="container-x grid gap-8 py-10 lg:grid-cols-4">
        <aside className="flex gap-1.5 overflow-x-auto lg:flex-col">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              onClick={() => goTo(tb.id)}
              className={cx(
                "flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                tab === tb.id ? "bg-[var(--gold-soft)] text-[var(--ink)]" : "text-[var(--muted)] hover:bg-[var(--bg2)]",
              )}
            >
              <tb.icon className={cx("h-4 w-4", tab === tb.id && "text-[var(--gold)]")} /> {tb.label}
            </button>
          ))}
        </aside>
        <div className="lg:col-span-3">
          {tab === "overview" && <OverviewTab goTo={goTo} />}
          {tab === "orders" && <OrdersTab />}
          {tab === "bookings" && <BookingsTab />}
          {tab === "addresses" && <AddressesTab />}
          {tab === "favorites" && <FavoritesTab />}
          {tab === "profile" && <ProfileTab />}
        </div>
      </div>
      <PatternDivider />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Spinner className="py-32" />}>
      <AccountInner />
    </Suspense>
  );
}