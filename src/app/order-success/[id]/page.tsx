"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2, Package, ArrowRight, Flame, Truck, PartyPopper, Bell,
} from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { etb, cx } from "@/lib/format";
import { Img, Spinner, PatternDivider } from "@/components/ui";
import { PayNowButton } from "@/components/payment-modal";
import { variationText } from "@/lib/cart";
import type { Order } from "@/lib/types";

export default function OrderSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLocale();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setOrder)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner className="py-32" />;
  const digital = !!order && order.paymentMethod !== "cod";
  const paid = order?.paymentStatus === "paid";
  const canPay = !!order && digital && order.paymentStatus === "pending" && order.status !== "cancelled";

  return (
    <div>
      <section className="relative overflow-hidden py-20">
        <Img src="/images/beans.jpg" alt="Freshly roasted Ethiopian coffee" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a0f08]/85 via-[#1a0f08]/70 to-[#1a0f08]/88" />
        <div className="container-x relative z-10 text-center text-[#f7efe2]">
          <span className="mx-auto grid h-16 w-16 animate-fade-up place-items-center rounded-full bg-[#d4af37] text-[#241a0e] shadow-2xl">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h1 className="font-display mt-5 text-3xl font-bold md:text-4xl">{t("orderPlaced")}</h1>
          {order ? (
            <p className="mt-2 text-sm text-[#e8dcc8]">
              Reference <strong className="font-mono text-[#d4af37]">{order.ref}</strong>
              {" · "}{etb(order.total)}
              {" · "}
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-bold", paid ? "bg-green-500/25 text-green-300" : "bg-white/15 text-[#e8dcc8]")}>
                {paid ? "Paid ✓" : digital ? "Payment pending" : "Cash on delivery"}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-[#e8dcc8]">Your order has been received.</p>
          )}
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      <div className="container-x relative z-10 -mt-8 max-w-2xl pb-16">
        {order && (
          <div className="card overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-5">
              <p className="text-sm font-semibold text-[var(--muted)]">
                Delivering to <strong className="text-[var(--ink)]">{order.area}, Addis Ababa</strong>
              </p>
              {canPay && (
                <PayNowButton
                  orderId={order.id}
                  amount={order.total}
                  method={order.paymentMethod}
                  onPaid={() => setOrder({ ...order, paymentStatus: "paid" })}
                />
              )}
            </div>
            <div className="space-y-3 p-5">
              {order.items.map((i) => (
                <div key={i.id} className="flex items-center gap-3">
                  <Img src={i.image} alt={i.name} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-[var(--muted)]">{variationText(i.variation)} × {i.quantity}</p>
                  </div>
                  <p className="text-sm font-bold">{etb(i.unitPrice * i.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-[var(--line)] p-5 text-sm">
              <div className="flex justify-between"><span className="text-[var(--muted)]">{t("subtotal")}</span><span>{etb(order.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">{t("deliveryFee")}</span><span>{order.deliveryFee === 0 ? t("free") : etb(order.deliveryFee)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-[var(--green)]"><span>{t("discount")}</span><span>−{etb(order.discount)}</span></div>}
              <div className="flex justify-between border-t border-[var(--line)] pt-2 text-base font-bold"><span>{t("total")}</span><span>{etb(order.total)}</span></div>
            </div>
            <div className="border-t border-[var(--line)] bg-[var(--bg2)]/60 p-5">
              <p className="label">What happens next</p>
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  { icon: Bell, title: "We confirm", desc: "Within hours" },
                  { icon: Flame, title: "Roasted & packed", desc: "Fresh to order" },
                  { icon: Truck, title: "Out for delivery", desc: "Same day in Addis" },
                  { icon: PartyPopper, title: "Enjoy your buna", desc: "Abol · Tona · Baraka" },
                ].map((s, i) => (
                  <div key={s.title} className="flex items-start gap-2.5 sm:block">
                    <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full", i === 0 ? "bg-[var(--gold)] text-[#241a0e]" : "border border-[var(--line)] bg-[var(--card)] text-[var(--coffee)]")}>
                      <s.icon className="h-4 w-4" />
                    </span>
                    <div className="sm:mt-2">
                      <p className="text-[13px] font-bold leading-tight">{s.title}</p>
                      <p className="text-[11px] text-[var(--muted)]">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/account?tab=orders" className="btn-primary">
            <Package className="h-4 w-4" /> {t("trackOrder")}
          </Link>
          <Link href="/shop" className="btn-outline">
            {t("browseProducts")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <PatternDivider />
    </div>
  );
}