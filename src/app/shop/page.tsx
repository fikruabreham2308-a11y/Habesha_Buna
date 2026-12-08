"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, PackageSearch } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { ProductCard } from "@/components/cards";
import { Spinner, EmptyState, Reveal, PatternDivider, Img } from "@/components/ui";
import type { ProductWithMeta, Category } from "@/lib/types";

export default function ShopPage() {
  const { t, pick } = useLocale();
  const [products, setProducts] = useState<ProductWithMeta[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState("new");

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then(setCategories).catch(() => {});
  }, []);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (debouncedQ) sp.set("q", debouncedQ);
    if (cat !== "all") sp.set("category", cat);
    sp.set("sort", sort);
    fetch(`/api/products?${sp}`)
      .then((r) => r.json())
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [debouncedQ, cat, sort]);

  const pills = useMemo(
    () => [{ slug: "all", name: t("all"), nameAm: "ሁሉም" }, ...categories],
    [categories, t],
  );

  return (
    <div>
      <section className="relative overflow-hidden py-20">
        <Img
          src="/images/beans.jpg"
          alt="Freshly roasted Ethiopian coffee beans"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/90 via-[#1a0f08]/70 to-[#1a0f08]/40" />
        <div className="container-x relative z-10">
          <span className="tag !text-[#d4af37]">{t("shop")}</span>
          <h1 className="font-display mt-3 text-4xl font-bold text-[#f7efe2] md:text-5xl">
            {t("orderCoffee")}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-[#e8dcc8]">
            Freshly roasted single-origin beans, traditional equipment and
            ceremony treats — delivered across Addis Ababa. Free delivery on
            orders over Br 3,000.
          </p>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      <section className="container-x py-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchProducts")}
              className="input !pl-11 !py-3"
              aria-label={t("search")}
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-[var(--muted)]" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input md:w-52" aria-label={t("sortBy")}>
              <option value="new">{t("newest")}</option>
              <option value="price_asc">{t("priceLow")}</option>
              <option value="price_desc">{t("priceHigh")}</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {pills.map((c) => (
            <button
              key={c.slug}
              onClick={() => setCat(c.slug)}
              className={cx(
                "rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors",
                cat === c.slug
                  ? "border-[var(--gold)] bg-[var(--gold)] text-[#241a0e]"
                  : "border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--gold)]",
              )}
            >
              {pick(c.name, c.nameAm)}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {loading ? (
            <Spinner />
          ) : products.length === 0 ? (
            <EmptyState icon={PackageSearch} title={t("noResults")} />
          ) : (
            <>
              <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                {products.length} products
              </p>
              <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
                {products.map((p, i) => (
                  <Reveal key={p.id} delay={Math.min(i, 7) * 60}>
                    <ProductCard p={p} />
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      <PatternDivider />
    </div>
  );
}