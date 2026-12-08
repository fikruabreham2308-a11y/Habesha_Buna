"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart, ShoppingBag, Zap, Truck, ShieldCheck, MapPin, Star, ChevronRight,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useCart, useFavorites } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { etb, cx, fmtDate } from "@/lib/format";
import { Img, Stars, QtyStepper, SectionHead, Reveal } from "@/components/ui";
import { ProductCard } from "@/components/cards";
import type { ProductWithMeta, Review } from "@/lib/types";

export function ProductDetail({
  p,
  reviews,
  rating,
  reviewCount,
  related,
}: {
  p: ProductWithMeta;
  reviews: Review[];
  rating: number;
  reviewCount: number;
  related: ProductWithMeta[];
}) {
  const { t, pick } = useLocale();
  const { add } = useCart();
  const { has, toggle } = useFavorites();
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [weight, setWeight] = useState(p.options.weights[0]?.label ?? "");
  const [roast, setRoast] = useState(p.options.roasts[0] ?? "");
  const [grind, setGrind] = useState(p.options.grinds[0] ?? "");
  const [size, setSize] = useState(p.options.sizes[0] ?? "");
  const [qty, setQty] = useState(1);
  const [myRating, setMyRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const unitPrice =
    p.options.weights.find((w) => w.label === weight)?.price ?? p.price;
  const variation = {
    weight: weight || undefined,
    roast: roast || undefined,
    grind: grind || undefined,
    size: size || undefined,
  };

  const addToCart = () => {
    add({
      productId: p.id, slug: p.slug, name: p.name, image: p.image,
      unitPrice, qty, stock: p.stock, variation,
    });
    toast(t("addedToCart"));
  };
  const buyNow = () => {
    add({
      productId: p.id, slug: p.slug, name: p.name, image: p.image,
      unitPrice, qty, stock: p.stock, variation,
    });
    router.push("/checkout");
  };

  const submitReview = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: p.id, rating: myRating, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      toast("Thank you! Your review will appear after moderation.");
      setComment("");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x py-10">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
        <Link href="/shop" className="hover:text-[var(--gold)]">{t("shop")}</Link>
        <ChevronRight className="h-3 w-3" />
        <span>{pick(p.category ?? "", p.categoryAm ?? "")}</span>
        <ChevronRight className="h-3 w-3" />
        <span className="text-[var(--ink)]">{pick(p.name, p.nameAm)}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg2)]">
            <Img src={p.image} alt={p.name} className="aspect-square w-full object-cover" />
            <button
              onClick={() => toggle(p.id)}
              className={cx(
                "absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[var(--card)]/90 shadow-lg backdrop-blur",
                has(p.id) ? "text-red-500" : "text-[var(--muted)] hover:text-red-500",
              )}
              aria-label="Toggle favorite"
            >
              <Heart className={cx("h-5 w-5", has(p.id) && "fill-red-500")} />
            </button>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <span className="tag">{pick(p.category ?? "", p.categoryAm ?? "")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold leading-tight md:text-4xl">
            {pick(p.name, p.nameAm)}
          </h1>
          <div className="mt-3 flex items-center gap-2">
            <Stars value={rating} size={16} />
            <span className="text-sm font-semibold">{rating.toFixed(1)}</span>
            <span className="text-sm text-[var(--muted)]">· {reviewCount} {t("reviews")}</span>
          </div>
          <p className="mt-5 text-3xl font-bold text-[var(--coffee)] dark:text-[var(--gold)]">
            {etb(unitPrice)}
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">{p.description}</p>

          {(p.origin || p.tastingNotes) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {p.origin && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-3 py-1.5 text-xs font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-[var(--gold)]" /> {p.origin}
                </span>
              )}
              {p.tastingNotes && (
                <span className="rounded-full bg-[var(--gold-soft)] px-3 py-1.5 text-xs font-semibold">
                  Notes: {p.tastingNotes}
                </span>
              )}
            </div>
          )}

          <div className="mt-6 space-y-5">
            {p.options.weights.length > 0 && (
              <div>
                <span className="label">{t("weight")}</span>
                <div className="flex flex-wrap gap-2">
                  {p.options.weights.map((w) => (
                    <button
                      key={w.label}
                      onClick={() => setWeight(w.label)}
                      className={cx(
                        "rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors",
                        weight === w.label
                          ? "border-[var(--gold)] bg-[var(--gold-soft)]"
                          : "border-[var(--line)] hover:border-[var(--gold)]",
                      )}
                    >
                      {w.label}
                      <span className="ml-2 text-xs text-[var(--muted)]">{etb(w.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {p.options.roasts.length > 0 && (
                <div>
                  <span className="label">{t("roast")}</span>
                  <select value={roast} onChange={(e) => setRoast(e.target.value)} className="input">
                    {p.options.roasts.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
              )}
              {p.options.grinds.length > 0 && (
                <div>
                  <span className="label">{t("grind")}</span>
                  <select value={grind} onChange={(e) => setGrind(e.target.value)} className="input">
                    {p.options.grinds.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </div>
              )}
              {p.options.sizes.length > 0 && (
                <div>
                  <span className="label">{t("size")}</span>
                  <select value={size} onChange={(e) => setSize(e.target.value)} className="input">
                    {p.options.sizes.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <QtyStepper value={qty} onChange={setQty} max={Math.max(1, p.stock)} />
              <span className={cx("text-sm font-semibold", p.stock > 0 ? "text-[var(--green)]" : "text-red-500")}>
                {p.stock > 0 ? `${t("inStock")} · ${p.stock}` : t("outOfStock")}
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={addToCart} disabled={p.stock === 0} className="btn-primary flex-1 !py-3.5 sm:flex-none sm:!px-8">
                <ShoppingBag className="h-4.5 w-4.5" /> {t("addToCart")}
              </button>
              <button onClick={buyNow} disabled={p.stock === 0} className="btn-gold flex-1 !py-3.5 sm:flex-none sm:!px-8">
                <Zap className="h-4.5 w-4.5" /> {t("buyNow")}
              </button>
            </div>
            <div className="grid gap-2.5 rounded-2xl bg-[var(--bg2)] p-4 text-[13px] font-medium text-[var(--muted)] sm:grid-cols-2">
              <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-[var(--gold)]" /> Same-day delivery in Addis Ababa</span>
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[var(--gold)]" /> Cash on delivery available</span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Reviews */}
      <section className="mt-16">
        <SectionHead tag={t("reviews")} title={`${t("reviews")} (${reviewCount})`} />
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            {reviews.length === 0 && (
              <p className="card p-6 text-sm text-[var(--muted)]">No reviews yet — be the first to share your experience.</p>
            )}
            {reviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--espresso)] text-xs font-bold text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
                      {r.authorName.charAt(0)}
                    </span>
                    <div>
                      <p className="text-sm font-bold">{r.authorName}</p>
                      <p className="text-xs text-[var(--muted)]">{fmtDate(r.createdAt)}</p>
                    </div>
                  </div>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-3 text-sm leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
          <div className="lg:col-span-2">
            <div className="card p-6">
              <h3 className="font-display text-lg font-bold">{t("writeReview")}</h3>
              {user ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <span className="label">{t("reviews")}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <button key={i} onClick={() => setMyRating(i)} aria-label={`${i} stars`}>
                          <Star className={cx("h-7 w-7 transition-colors", i <= myRating ? "fill-[var(--gold)] text-[var(--gold)]" : "text-[var(--line)] hover:text-[var(--gold)]")} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                    placeholder="How was the aroma, freshness, taste…?"
                    className="input"
                  />
                  <button onClick={submitReview} disabled={submitting || comment.trim().length < 5} className="btn-primary w-full">
                    {submitting ? t("loading") : t("submit")}
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--muted)]">
                  Please{" "}
                  <Link href={`/login?next=${encodeURIComponent(`/shop/${p.slug}`)}`} className="font-bold text-[var(--gold)] hover:underline">
                    {t("signIn")}
                  </Link>{" "}
                  to write a review.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-16">
          <SectionHead tag={t("shop")} title="You may also like" />
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {related.map((rp) => <ProductCard key={rp.id} p={rp} />)}
          </div>
        </section>
      )}
    </div>
  );
}