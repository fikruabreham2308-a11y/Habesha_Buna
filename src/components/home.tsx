"use client";
import Link from "next/link";
import {
  ArrowRight, CalendarHeart, ShoppingBag, Flame, Droplets, Coffee,
  Wind, Popcorn, GlassWater, MapPin, Phone, Quote, Sparkles,
} from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { Reveal, SectionHead, Stars, Img, PatternDivider, JebenaIcon } from "@/components/ui";
import { ProductCard, PackageCard } from "@/components/cards";
import type { ProductWithMeta, Package, Review } from "@/lib/types";

const ROUNDS = [
  { num: "01", name: "Abol", am: "አቦል", desc: "The first and strongest round — bold, deep and awakening. It opens the conversation and honors the guests." },
  { num: "02", name: "Tona", am: "ቶና", desc: "The second round, mellowed from the same grounds. Stories deepen and the room grows warmer." },
  { num: "03", name: "Baraka", am: "በረካ", desc: "The third round — the blessing. To drink Baraka is to leave with grace, good fortune and peace." },
];

const STEPS = [
  { icon: Droplets, title: "Wash the beans", desc: "Green beans are rinsed by hand until the water runs clear." },
  { icon: Flame, title: "Roast over coals", desc: "Roasted in a flat pan until dark and glistening, then shared for their aroma." },
  { icon: Sparkles, title: "Grind by hand", desc: "Pounded in a mukecha mortar to a fine, fragrant powder." },
  { icon: Coffee, title: "Brew in the jebena", desc: "Coffee and water rise together in the clay pot over charcoal." },
  { icon: GlassWater, title: "Serve in sini", desc: "Poured from a height into small cups, without stopping, eldest first." },
  { icon: Wind, title: "Incense & snacks", desc: "Frankincense drifts while popcorn and kolo are passed around." },
];

export function HomeView({
  featured,
  packages,
  testimonials,
}: {
  featured: ProductWithMeta[];
  packages: Package[];
  testimonials: Review[];
}) {
  const { t } = useLocale();
  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[86vh] items-center overflow-hidden">
        <Img src="/images/hero.jpg" alt="Ethiopian coffee ceremony" className="animate-hero-zoom absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/85 via-[#1a0f08]/55 to-[#1a0f08]/20" />
        <div className="container-x relative z-10 py-24">
          <div className="max-w-2xl text-[#f7efe2]">
            <span className="tag animate-fade-up !text-[#d4af37]">{t("heroTag")}</span>
            <h1 className="font-display animate-fade-up delay-1 mt-5 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
              {t("heroTitle")}
            </h1>
            <p className="animate-fade-up delay-2 mt-6 max-w-xl text-[16px] leading-relaxed text-[#e8dcc8]">
              {t("heroSub")}
            </p>
            <div className="animate-fade-up delay-3 mt-9 flex flex-wrap gap-3">
              <Link href="/ceremony" className="btn-gold !px-7 !py-3.5 !text-[15px]">
                <CalendarHeart className="h-5 w-5" /> {t("bookCeremony")}
              </Link>
              <Link href="/shop" className="btn-outline !border-[#f7efe2]/50 !px-7 !py-3.5 !text-[15px] !text-[#f7efe2] hover:!border-[#d4af37] hover:!text-[#d4af37]">
                <ShoppingBag className="h-5 w-5" /> {t("orderCoffee")}
              </Link>
            </div>
            <div className="animate-fade-up delay-3 mt-12 flex flex-wrap gap-x-10 gap-y-4">
              {[
                ["2,400+", "Ceremonies hosted"],
                ["12", "Single-origin coffees"],
                ["100%", "Ethiopian Arabica"],
              ].map(([v, l]) => (
                <div key={l}>
                  <p className="font-display text-3xl font-bold text-[#d4af37]">{v}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-[#e8dcc8]/80">{l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      {/* Services */}
      <section className="section-pad">
        <div className="container-x">
          <SectionHead tag="Habesha Buna" title={t("ourServices")} center />
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                img: "/images/package-traditional.jpg",
                icon: CalendarHeart,
                title: t("serviceCeremony"),
                desc: t("serviceCeremonyDesc"),
                href: "/ceremony",
                cta: t("bookCeremony"),
              },
              {
                img: "/images/beans.jpg",
                icon: ShoppingBag,
                title: t("serviceShop"),
                desc: t("serviceShopDesc"),
                href: "/shop",
                cta: t("orderCoffee"),
              },
            ].map((s, i) => (
              <Reveal key={s.href} delay={i * 120}>
                <Link href={s.href} className="card card-hover group block overflow-hidden">
                  <div className="relative h-64 overflow-hidden">
                    <Img src={s.img} alt={s.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-4 left-5 grid h-12 w-12 place-items-center rounded-full bg-[var(--gold)] text-[#241a0e]">
                      <s.icon className="h-5.5 w-5.5" />
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--muted)]">{s.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--gold)]">
                      {s.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead tag={t("shop")} title={t("featuredProducts")} />
            <Link href="/shop" className="btn-outline mb-10">
              {t("viewAll")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 90}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Three rounds */}
      <section className="pattern-faint relative bg-[#241610] py-20 text-[#f3eadc] dark:bg-[#100b07]">
        <PatternDivider />
        <div className="container-x py-6">
          <div className="mb-12 text-center">
            <span className="tag justify-center !text-[#d4af37]">{t("howItWorks")}</span>
            <h2 className="font-display mt-3 text-3xl font-bold md:text-4xl">{t("theThreeRounds")}</h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#b29e8a]">
              One brewing, three pourings — a rhythm of hospitality perfected over centuries.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {ROUNDS.map((r, i) => (
              <Reveal key={r.name} delay={i * 120}>
                <div className="h-full rounded-2xl border border-[#d4af37]/25 bg-white/[0.04] p-7 backdrop-blur-sm">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-4xl font-bold text-[#d4af37]/60">{r.num}</span>
                    <span className="text-lg font-bold text-[#d4af37]">{r.am}</span>
                  </div>
                  <h3 className="font-display mt-4 text-2xl font-bold">{r.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#d8c9b4]">{r.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/about" className="btn-gold">
              {t("cultureTitle")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Packages */}
      <section className="section-pad">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead tag={t("ceremony")} title={t("popularPackages")} />
            <Link href="/ceremony" className="btn-outline mb-10">
              {t("viewAll")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {packages.map((pkg, i) => (
              <Reveal key={pkg.id} delay={i * 110}>
                <PackageCard pkg={pkg} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <SectionHead tag="Jebena Buna" title={t("howItWorks")} center />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <div className="card flex h-full items-start gap-4 p-5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--gold-soft)] text-[var(--coffee)]">
                    <s.icon className="h-5.5 w-5.5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--gold)]">
                      Step {i + 1}
                    </p>
                    <h3 className="font-display mt-0.5 text-lg font-bold">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Culture teaser */}
      <section className="section-pad">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="overflow-hidden rounded-3xl">
                <Img src="/images/package-premium.jpg" alt="Premium Ethiopian coffee ceremony" className="aspect-[4/3] w-full object-cover" />
              </div>
              <div className="card absolute -bottom-6 -right-3 hidden items-center gap-3 px-5 py-4 shadow-xl sm:flex">
                <JebenaIcon className="h-8 w-8 text-[var(--gold)]" />
                <div>
                  <p className="font-display text-lg font-bold leading-none">Since 2012</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Serving authentic buna</p>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <span className="tag">{t("about")}</span>
            <h2 className="font-display mt-3 text-3xl font-bold leading-tight md:text-4xl">
              {t("cultureTitle")}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">
              Ethiopia is the birthplace of coffee. In every home, the ceremony —
              <em> Jebena Buna</em> — is how we welcome, celebrate, mourn and
              connect. The scent of roasting beans and frankincense is the scent
              of belonging.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm font-medium">
              {[
                "UNESCO-recognized heritage of hospitality",
                "Green beans roasted fresh at your gathering",
                "Ketema grass, incense, popcorn & kolo included",
              ].map((x) => (
                <li key={x} className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rotate-45 bg-[var(--gold)]" /> {x}
                </li>
              ))}
            </ul>
            <Link href="/about" className="btn-primary mt-7">
              {t("about")} <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-[var(--bg2)] py-20">
        <div className="container-x">
          <SectionHead tag={t("reviews")} title={t("testimonials")} center />
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((r, i) => (
              <Reveal key={r.id} delay={i * 110}>
                <div className="card relative h-full p-6">
                  <Quote className="absolute right-5 top-5 h-7 w-7 text-[var(--gold)]/30" />
                  <Stars value={r.rating} />
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">“{r.comment}”</p>
                  <div className="mt-5 flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--espresso)] text-sm font-bold text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
                      {r.authorName.charAt(0)}
                    </span>
                    <div>
                      <p className="text-sm font-bold">{r.authorName}</p>
                      <p className="text-xs text-[var(--muted)]">Verified customer</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Contact strip */}
      <section className="section-pad">
        <div className="container-x">
          <Reveal>
            <div className="pattern-faint card flex flex-col items-center gap-6 overflow-hidden p-10 text-center md:p-14">
              <span className="tag justify-center">{t("contactUs")}</span>
              <h2 className="font-display max-w-xl text-3xl font-bold md:text-4xl">
                Let the aroma of fresh buna fill your next gathering
              </h2>
              <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-semibold text-[var(--muted)]">
                <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[var(--gold)]" /> Bole Road, Addis Ababa</span>
                <span className="inline-flex items-center gap-2"><Phone className="h-4 w-4 text-[var(--gold)]" /> +251 911 234 567</span>
                <span className="inline-flex items-center gap-2"><Popcorn className="h-4 w-4 text-[var(--gold)]" /> Popcorn & kolo always included</span>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/ceremony" className="btn-gold">{t("bookCeremony")}</Link>
                <Link href="/contact" className="btn-outline">{t("contact")}</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}