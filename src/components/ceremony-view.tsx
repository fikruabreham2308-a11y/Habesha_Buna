"use client";
import Link from "next/link";
import {
  ArrowRight, Check, Clock, Users, CalendarHeart, Sparkles, Info,
} from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { etb } from "@/lib/format";
import { Img, Reveal, SectionHead, PatternDivider } from "@/components/ui";
import type { Package, Addon } from "@/lib/types";

export function CeremonyView({ packages, addons }: { packages: Package[]; addons: Addon[] }) {
  const { t, pick } = useLocale();
  return (
    <div>
      <section className="relative overflow-hidden py-24">
        <Img src="/images/package-traditional.jpg" alt="Traditional Ethiopian coffee ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/88 via-[#1a0f08]/65 to-[#1a0f08]/30" />
        <div className="container-x relative z-10">
          <span className="tag !text-[#d4af37]">{t("ceremony")}</span>
          <h1 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-tight text-[#f7efe2] md:text-5xl">
            {t("serviceCeremony")}
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-[#e8dcc8]">
            {t("serviceCeremonyDesc")} {t("bookingPolicy")}
          </p>
          <a href="#packages" className="btn-gold mt-8">
            <CalendarHeart className="h-4.5 w-4.5" /> {t("selectPackage")}
          </a>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>

      <section id="packages" className="section-pad">
        <div className="container-x">
          <SectionHead tag={t("popularPackages")} title={t("selectPackage")} sub="Every package includes setup, brewing, serving and cleanup. Prices in Ethiopian Birr (ETB)." />
          <div className="space-y-10">
            {packages.map((pkg, i) => (
              <Reveal key={pkg.id}>
                <div className={`card grid overflow-hidden lg:grid-cols-2 ${i % 2 ? "lg:[direction:rtl]" : ""}`}>
                  <div className="relative min-h-64 [direction:ltr]">
                    <Img src={pkg.image} alt={pkg.name} className="absolute inset-0 h-full w-full object-cover" />
                    {pkg.featured && (
                      <span className="absolute left-4 top-4 rounded-full bg-[var(--gold)] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#241a0e]">
                        {t("featured")}
                      </span>
                    )}
                  </div>
                  <div className="p-7 [direction:ltr] md:p-9">
                    <h2 className="font-display text-2xl font-bold">{pick(pkg.name, pkg.nameAm)}</h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{pkg.description}</p>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-[var(--gold)]" /> {pkg.durationMinutes} {t("minutes")}</span>
                      <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-[var(--gold)]" /> {pkg.baseGuests}–{pkg.maxGuests} {t("guests")}</span>
                      <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-[var(--gold)]" /> {etb(pkg.extraGuestFee)} {t("perExtraGuest")}</span>
                    </div>
                    <p className="label mt-6">{t("includes")}</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {pkg.services.map((s) => (
                        <li key={s} className="flex items-start gap-2 text-sm">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> {s}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">{t("from")}</p>
                        <p className="font-display text-3xl font-bold text-[var(--coffee)] dark:text-[var(--gold)]">{etb(pkg.price)}</p>
                      </div>
                      <Link href={`/ceremony/book?package=${pkg.slug}`} className="btn-primary !px-7">
                        {t("bookNow")} <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg2)] py-16">
        <div className="container-x">
          <SectionHead tag={t("optionalServices")} title="Enhance your ceremony" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {addons.map((a, i) => (
              <Reveal key={a.id} delay={i * 70}>
                <div className="card flex h-full items-start justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-display text-[16px] font-bold">{pick(a.name, a.nameAm)}</h3>
                    <p className="mt-1.5 text-sm text-[var(--muted)]">{a.description}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--gold-soft)] px-3 py-1.5 text-sm font-bold">
                    {etb(a.price)}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[var(--gold)]/40 bg-[var(--gold-soft)]/50 p-5 text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--gold)]" />
            <p>
              <strong>Booking policy:</strong> {t("bookingPolicy")} We host a limited
              number of ceremonies per day to keep every experience authentic —
              book early for weekends and holidays.{" "}
              <Link href="/about" className="font-bold text-[var(--gold)] hover:underline">
                Learn about the three rounds →
              </Link>
            </p>
          </div>
        </div>
      </section>
      <PatternDivider />
    </div>
  );
}