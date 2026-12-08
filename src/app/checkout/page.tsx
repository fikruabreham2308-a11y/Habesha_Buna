"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShoppingBag, Tag, CheckCircle2, MapPin } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useCart, variationText } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { etb, cx } from "@/lib/format";
import { Img, Spinner, Field, EmptyState } from "@/components/ui";
import { PaymentModal } from "@/components/payment-modal";
import type { Address } from "@/lib/types";
import type { DeliveryArea, PaymentMethodSetting } from "@/db/schema";

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, subtotal, clear } = useCart();
  const { t, pick } = useLocale();
  const { toast } = useToast();
  const router = useRouter();

  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [methods, setMethods] = useState<PaymentMethodSetting[]>([]);
  const [threshold, setThreshold] = useState(3000);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [details, setDetails] = useState("");
  const [notes, setNotes] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState("cod");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discount: number } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [payTarget, setPayTarget] = useState<{ id: string; total: number } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        const ars: DeliveryArea[] = s.deliveryAreas ?? [];
        setAreas(ars);
        setMethods(s.paymentMethods ?? []);
        setThreshold(s.freeDeliveryThreshold ?? 3000);
        if (ars[0]) setArea(ars[0].name);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setName((n) => n || user.name);
    setPhone((p) => p || user.phone);
    fetch("/api/addresses")
      .then((r) => r.json())
      .then((rows: Address[]) => {
        if (!Array.isArray(rows)) return;
        setAddresses(rows);
        const def = rows.find((a) => a.isDefault) ?? rows[0];
        if (def) {
          setName(def.recipient);
          setPhone(def.phone);
          setArea(def.area);
          setDetails(def.details);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const areaFee = areas.find((a) => a.name === area)?.fee ?? 0;
  const freeDelivery = subtotal >= threshold;
  const deliveryFee = freeDelivery ? 0 : areaFee;
  const discount = promo?.discount ?? 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const applyPromo = async () => {
    if (!promoInput.trim()) return;
    try {
      const res = await fetch("/api/promotions?action=validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid code");
      setPromo({ code: data.code, discount: data.discount });
      toast(`Code ${data.code} applied — you saved ${etb(data.discount)}!`);
    } catch (e) {
      setPromo(null);
      toast(e instanceof Error ? e.message : "Invalid code", "error");
    }
  };

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty, variation: i.variation })),
          customerName: name, phone, area, addressDetails: details,
          notes, paymentMethod: method, promoCode: promo?.code ?? "", saveAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Order failed");
      clear();
      if (method !== "cod") {
        // Modern digital payment step: approve with a confirmation code.
        setPayTarget({ id: data.id, total: data.total });
      } else {
        toast(t("orderPlaced"));
        router.push(`/order-success/${data.id}`);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Order failed", "error");
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading) return <Spinner className="py-32" />;
  if (!user) {
    return (
      <div className="container-x max-w-md py-24">
        <div className="card p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-[var(--gold)]" />
          <h1 className="font-display mt-4 text-2xl font-bold">{t("signIn")}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Sign in to complete your order — your cart is saved.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login?next=%2Fcheckout" className="btn-primary">{t("signIn")}</Link>
            <Link href="/register?next=%2Fcheckout" className="btn-outline">{t("register")}</Link>
          </div>
        </div>
      </div>
    );
  }
  if (payTarget) {
    return (
      <div className="min-h-[70vh]">
        <PaymentModal
          open
          onClose={() => router.push(`/order-success/${payTarget.id}`)}
          onPaid={() => router.push(`/order-success/${payTarget.id}`)}
          amount={payTarget.total}
          method={method}
          orderId={payTarget.id}
        />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="container-x py-20">
        <EmptyState icon={ShoppingBag} title={t("emptyCart")} action={<Link href="/shop" className="btn-primary mt-2">{t("browseProducts")}</Link>} />
      </div>
    );
  }
  if (loading) return <Spinner className="py-32" />;

  const valid = name.trim().length >= 2 && phone.trim().length >= 9 && !!area && details.trim().length >= 3;

  return (
    <div>
      <section className="border-b border-[var(--line)] bg-[var(--bg2)] py-12">
        <div className="container-x">
          <span className="tag">{t("checkout")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold md:text-4xl">{t("checkout")}</h1>
        </div>
      </section>
      <div className="container-x grid gap-8 py-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-5 p-6">
            <h2 className="font-display text-lg font-bold">1 · {t("deliveryAddress")}</h2>
            {addresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addresses.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => { setName(a.recipient); setPhone(a.phone); setArea(a.area); setDetails(a.details); }}
                    className={cx(
                      "rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors",
                      details === a.details ? "border-[var(--gold)] bg-[var(--gold-soft)]/60" : "border-[var(--line)] hover:border-[var(--gold)]",
                    )}
                  >
                    <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[var(--gold)]" /> {a.label} · {a.area}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")}>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </Field>
              <Field label={t("phone")}>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251 9…" className="input" />
              </Field>
              <Field label="Delivery area" hint={freeDelivery ? "Free delivery unlocked 🎉" : `Fee: ${etb(areaFee)}`}>
                <select value={area} onChange={(e) => setArea(e.target.value)} className="input">
                  {areas.map((a) => (
                    <option key={a.name} value={a.name}>{a.name}{a.fee > 0 ? ` — ${etb(a.fee)}` : " — Free"}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("address")}>
                <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Landmark, street, house…" className="input" />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-4 w-4 accent-[var(--gold)]" />
              Save this address to my account
            </label>
            <Field label={t("notes")}>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Delivery time preference, gate code…" className="input" />
            </Field>
          </div>

          <div className="card p-6">
            <h2 className="font-display mb-4 text-lg font-bold">2 · {t("paymentMethod")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {methods.map((m) => (
                <label
                  key={m.id}
                  className={cx(
                    "flex items-center gap-3 rounded-2xl border p-4 text-sm font-semibold",
                    m.enabled ? "cursor-pointer" : "opacity-55",
                    method === m.id && m.enabled ? "border-[var(--gold)] bg-[var(--gold-soft)]/60" : "border-[var(--line)]",
                  )}
                >
                  <input
                    type="radio" name="payment" disabled={!m.enabled}
                    checked={method === m.id} onChange={() => setMethod(m.id)}
                    className="h-4 w-4 accent-[var(--gold)]"
                  />
                  <span>
                    {pick(m.name, m.nameAm)}
                    {m.note && <span className="ml-2 rounded-full bg-[var(--bg2)] px-2 py-0.5 text-[10px] font-bold uppercase">{m.note}</span>}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-[var(--muted)]">
              Pay instantly with telebirr (secure sandbox demo — no real charge)
              or choose cash on delivery. Digital payments are approved with a
              confirmation code right after placing your order.
            </p>
          </div>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold">{t("orderSummary")}</h2>
            <div className="mt-4 max-h-56 space-y-3 overflow-y-auto pr-1">
              {items.map((i) => (
                <div key={i.key} className="flex items-center gap-3">
                  <Img src={i.image} alt={i.name} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{i.name}</p>
                    <p className="truncate text-[11px] text-[var(--muted)]">{variationText(i.variation)} × {i.qty}</p>
                  </div>
                  <p className="text-[13px] font-bold">{etb(i.unitPrice * i.qty)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2 border-t border-[var(--line)] pt-4">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={t("promoCode")} className="input !pl-9 uppercase"
                />
              </div>
              <button onClick={applyPromo} className="btn-outline !px-4">{t("apply")}</button>
            </div>
            {promo && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[var(--green)]">
                <CheckCircle2 className="h-3.5 w-3.5" /> {promo.code} · −{etb(promo.discount)}
              </p>
            )}
            <div className="mt-4 space-y-2.5 border-t border-[var(--line)] pt-4 text-sm">
              <div className="flex justify-between"><span className="text-[var(--muted)]">{t("subtotal")}</span><span className="font-semibold">{etb(subtotal)}</span></div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t("deliveryFee")}</span>
                <span className="font-semibold">{freeDelivery ? <span className="text-[var(--green)]">{t("free")}</span> : etb(deliveryFee)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[var(--green)]"><span>{t("discount")}</span><span className="font-semibold">−{etb(discount)}</span></div>
              )}
              <div className="flex justify-between border-t border-[var(--line)] pt-3 text-lg font-bold">
                <span>{t("total")}</span><span className="text-[var(--coffee)] dark:text-[var(--gold)]">{etb(total)}</span>
              </div>
            </div>
            <button onClick={placeOrder} disabled={!valid || placing} className="btn-gold mt-5 w-full !py-3.5">
              {placing ? t("loading") : method !== "cod" ? `${t("placeOrder")} & Pay · ${etb(total)}` : `${t("placeOrder")} · ${etb(total)}`}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}