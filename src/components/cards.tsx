"use client";
import Link from "next/link";
import { Heart, ShoppingBag, Clock, Users, ArrowRight } from "lucide-react";
import { useCart, useFavorites } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { etb, cx } from "@/lib/format";
import { Img, Stars } from "@/components/ui";
import type { ProductWithMeta, Package } from "@/lib/types";

export function ProductCard({ p }: { p: ProductWithMeta }) {
  const { add } = useCart();
  const { has, toggle } = useFavorites();
  const { t, pick } = useLocale();
  const { toast } = useToast();
  const firstWeight = p.options.weights[0];
  const unitPrice = firstWeight ? firstWeight.price : p.price;

  const quickAdd = () => {
    add({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.image,
      unitPrice,
      qty: 1,
      stock: p.stock,
      variation: {
        weight: firstWeight?.label,
        roast: p.options.roasts[0],
        grind: p.options.grinds[0],
        size: p.options.sizes[0],
      },
    });
    toast(t("addedToCart"));
  };

  return (
    <div className="card card-hover group relative overflow-hidden">
      <Link href={`/shop/${p.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-[var(--bg2)]">
          <Img
            src={p.image}
            alt={p.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {p.stock === 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              {t("outOfStock")}
            </span>
          )}
          {p.featured && p.stock > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-[var(--gold)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#241a0e]">
              {t("featured")}
            </span>
          )}
        </div>
      </Link>
      <button
        onClick={() => toggle(p.id)}
        aria-label="Toggle favorite"
        className={cx(
          "absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-[var(--card)]/90 shadow-md backdrop-blur transition-colors",
          has(p.id) ? "text-red-500" : "text-[var(--muted)] hover:text-red-500",
        )}
      >
        <Heart className={cx("h-4.5 w-4.5", has(p.id) && "fill-red-500")} />
      </button>
      <div className="p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--gold)]">
          {pick(p.category ?? "", p.categoryAm ?? "")}
        </p>
        <Link href={`/shop/${p.slug}`}>
          <h3 className="font-display mt-1 line-clamp-1 text-[15.5px] font-bold hover:text-[var(--coffee)]">
            {pick(p.name, p.nameAm)}
          </h3>
        </Link>
        <div className="mt-1.5 flex items-center gap-1.5">
          <Stars value={p.rating ?? 0} />
          <span className="text-xs text-[var(--muted)]">({p.reviewCount ?? 0})</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[15px] font-bold">
            {p.options.weights.length > 1 && (
              <span className="mr-1 text-xs font-medium text-[var(--muted)]">{t("from")}</span>
            )}
            {etb(unitPrice)}
          </p>
          <button
            onClick={quickAdd}
            disabled={p.stock === 0}
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--espresso)] text-[var(--bg)] transition-colors hover:bg-[var(--coffee)] disabled:opacity-40 dark:bg-[var(--gold)] dark:text-[#241a0e]"
            aria-label={t("addToCart")}
            title={t("addToCart")}
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PackageCard({ pkg }: { pkg: Package }) {
  const { t, pick } = useLocale();
  return (
    <div className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--bg2)]">
        <Img
          src={pkg.image}
          alt={pkg.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {pkg.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--gold)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#241a0e]">
            {t("featured")}
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1.5 text-sm font-bold text-white backdrop-blur">
          {etb(pkg.price)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold leading-snug">{pick(pkg.name, pkg.nameAm)}</h3>
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--muted)]">
          {pkg.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[var(--gold)]" />
            {pkg.durationMinutes} {t("minutes")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[var(--gold)]" />
            {t("upTo")} {pkg.maxGuests} {t("guests")}
          </span>
        </div>
        <Link href={`/ceremony/book?package=${pkg.slug}`} className="btn-primary mt-5 w-full">
          {t("bookNow")} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}