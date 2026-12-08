"use client";
import Link from "next/link";
import { Trash2, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { useCart, variationText } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { etb } from "@/lib/format";
import { Img, QtyStepper, EmptyState, PatternDivider } from "@/components/ui";

export default function CartPage() {
  const { items, setQty, remove, subtotal, count } = useCart();
  const { t } = useLocale();
  return (
    <div>
      <section className="border-b border-[var(--line)] bg-[var(--bg2)] py-12">
        <div className="container-x">
          <span className="tag">{t("cart")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold md:text-4xl">
            {t("cart")} <span className="text-[var(--muted)]">({count})</span>
          </h1>
        </div>
      </section>
      <div className="container-x py-10">
        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={t("emptyCart")}
            sub="Freshly roasted beans, jebenas, kolo and more await you."
            action={<Link href="/shop" className="btn-primary mt-2">{t("browseProducts")}</Link>}
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {items.map((i) => (
                <div key={i.key} className="card flex gap-4 p-4">
                  <Link href={`/shop/${i.slug}`} className="shrink-0">
                    <Img src={i.image} alt={i.name} className="h-24 w-24 rounded-xl object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link href={`/shop/${i.slug}`} className="font-display text-[15.5px] font-bold hover:text-[var(--coffee)]">
                          {i.name}
                        </Link>
                        {variationText(i.variation) && (
                          <p className="mt-0.5 text-xs font-medium text-[var(--muted)]">{variationText(i.variation)}</p>
                        )}
                        <p className="mt-1 text-sm font-semibold text-[var(--gold)]">{etb(i.unitPrice)}</p>
                      </div>
                      <button
                        onClick={() => remove(i.key)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                        aria-label={t("delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QtyStepper value={i.qty} onChange={(n) => setQty(i.key, n)} max={Math.max(1, i.stock)} small />
                      <p className="text-[15px] font-bold">{etb(i.unitPrice * i.qty)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <aside className="h-fit lg:sticky lg:top-24">
              <div className="card p-6">
                <h2 className="font-display text-lg font-bold">{t("orderSummary")}</h2>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between"><span className="text-[var(--muted)]">{t("subtotal")}</span><span className="font-semibold">{etb(subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">{t("deliveryFee")}</span><span className="text-xs font-medium text-[var(--muted)]">calculated at checkout</span></div>
                  <div className="flex justify-between border-t border-[var(--line)] pt-3 text-base font-bold">
                    <span>{t("total")}</span><span>{etb(subtotal)}</span>
                  </div>
                </div>
                <Link href="/checkout" className="btn-gold mt-5 w-full !py-3.5">
                  {t("checkout")} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/shop" className="btn-outline mt-3 w-full">{t("browseProducts")}</Link>
                <p className="mt-4 flex items-start gap-2 text-xs leading-snug text-[var(--muted)]">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
                  Free delivery within Addis Ababa on orders over Br 3,000. Promo codes can be applied at checkout.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
      <PatternDivider />
    </div>
  );
}