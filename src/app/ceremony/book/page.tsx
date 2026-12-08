"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarHeart, CheckCircle2, Clock, Users, MapPin, User, Lock, ArrowRight,
  Bell, UserCheck, Coffee, Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { etb, cx, EVENT_TYPES, TIME_SLOTS, fmtDate } from "@/lib/format";
import { Img, Spinner, Field, PatternDivider } from "@/components/ui";
import { PaymentModal, PayNowButton } from "@/components/payment-modal";
import type { Package, Addon } from "@/lib/types";
import type { PaymentMethodSetting } from "@/db/schema";

function BookingForm() {
  const sp = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { t, pick, locale } = useLocale();
  const { toast } = useToast();

  const [packages, setPackages] = useState<Package[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [methods, setMethods] = useState<PaymentMethodSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [pkgId, setPkgId] = useState("");
  const [eventType, setEventType] = useState("family");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("15:00");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(10);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ id: string; ref: string; totalPrice: number } | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [paid, setPaid] = useState(false);

  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([
      fetch("/api/packages").then((r) => r.json()),
      fetch("/api/addons").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ])
      .then(([pkgs, ads, settings]) => {
        setPackages(Array.isArray(pkgs) ? pkgs : []);
        setAddons(Array.isArray(ads) ? ads : []);
        setBlocked(settings.bookingBlockedDates ?? []);
        setMethods((settings.paymentMethods ?? []).filter((m: PaymentMethodSetting) => m.enabled));
        const wanted = sp.get("package");
        const match = Array.isArray(pkgs)
          ? pkgs.find((p: Package) => p.slug === wanted || p.id === wanted)
          : null;
        const initial = match ?? (Array.isArray(pkgs) ? pkgs[0] : null);
        if (initial) {
          setPkgId(initial.id);
          setGuests(initial.baseGuests);
        }
      })
      .catch(() => toast("Failed to load packages", "error"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pkg = packages.find((p) => p.id === pkgId);
  const extraGuests = pkg ? Math.max(0, guests - pkg.baseGuests) : 0;
  const extrasTotal = pkg ? extraGuests * pkg.extraGuestFee : 0;
  const addonsTotal = useMemo(
    () => addons.filter((a) => selectedAddons.includes(a.id)).reduce((s, a) => s + a.price, 0),
    [addons, selectedAddons],
  );
  const total = (pkg?.price ?? 0) + extrasTotal + addonsTotal;
  const dateBlocked = !!eventDate && blocked.includes(eventDate);
  const valid =
    !!pkg && !!eventDate && eventDate >= tomorrow && !dateBlocked &&
    !!eventTime && location.trim().length >= 3 && guests >= 1 &&
    guests <= (pkg?.maxGuests ?? 500);

  const submit = async () => {
    if (!valid || !pkg) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id, eventType, eventDate, eventTime,
          location, guests, addonIds: selectedAddons,
          specialInstructions: instructions, paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Booking failed");
      setSuccess({ id: data.id, ref: data.ref, totalPrice: data.totalPrice });
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (paymentMethod !== "cod") {
        setPayOpen(true);
      } else {
        toast(t("bookingPlaced"));
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Booking failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) return <Spinner className="py-32" />;

  /* ---------- Success screen ---------- */
  if (success) {
    const digital = paymentMethod !== "cod";
    return (
      <div>
        <section className="relative overflow-hidden py-20">
          <Img src={pkg?.image ?? "/images/package-traditional.jpg"} alt="Ceremony" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1a0f08]/80 via-[#1a0f08]/70 to-[#1a0f08]/85" />
          <div className="container-x relative z-10 text-center text-[#f7efe2]">
            <span className="mx-auto grid h-16 w-16 animate-fade-up place-items-center rounded-full bg-[#d4af37] text-[#241a0e] shadow-2xl">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <h1 className="font-display mt-5 text-3xl font-bold md:text-4xl">{t("bookingPlaced")}</h1>
            <p className="mt-2 text-sm text-[#e8dcc8]">
              Reference <strong className="font-mono text-[#d4af37]">{success.ref}</strong>
              {" · "}{etb(success.totalPrice)}
              {" · "}
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-bold", paid ? "bg-green-500/25 text-green-300" : "bg-white/15 text-[#e8dcc8]")}>
                {paid ? "Paid ✓" : digital ? "Payment pending" : "Pay at the event"}
              </span>
            </p>
          </div>
          <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
        </section>

        <div className="container-x relative z-10 -mt-8 max-w-3xl pb-16">
          <div className="card overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center gap-4 border-b border-[var(--line)] p-5">
              <Img src={pkg?.image ?? ""} alt={pkg?.name ?? ""} className="h-16 w-16 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold">{pkg ? pick(pkg.name, pkg.nameAm) : "Ceremony"}</p>
                <p className="text-xs text-[var(--muted)]">{EVENT_TYPES.find((e) => e.value === eventType)?.label}</p>
              </div>
              {!paid && digital && (
                <PayNowButton bookingId={success.id} amount={success.totalPrice} method={paymentMethod} onPaid={() => { setPaid(true); toast("Payment received!"); }} />
              )}
            </div>
            <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2.5"><CalendarHeart className="h-4.5 w-4.5 shrink-0 text-[var(--gold)]" /> {fmtDate(eventDate)} at {eventTime}</p>
              <p className="flex items-center gap-2.5"><MapPin className="h-4.5 w-4.5 shrink-0 text-[var(--gold)]" /> {location}</p>
              <p className="flex items-center gap-2.5"><Users className="h-4.5 w-4.5 shrink-0 text-[var(--gold)]" /> {guests} {t("guests")}</p>
              <p className="flex items-center gap-2.5"><Wallet className="h-4.5 w-4.5 shrink-0 text-[var(--gold)]" /> {paid ? `Paid via ${paymentMethod}` : digital ? `${paymentMethod} — pending` : "Cash at the event"}</p>
            </div>
            <div className="border-t border-[var(--line)] bg-[var(--bg2)]/60 p-5">
              <p className="label">What happens next</p>
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  { icon: CheckCircle2, title: "Request received", desc: "Just now" },
                  { icon: Bell, title: "We confirm", desc: "Within 24 hours" },
                  { icon: UserCheck, title: "Attendant assigned", desc: "Before your event" },
                  { icon: Coffee, title: "Ceremony day", desc: "Abol · Tona · Baraka" },
                ].map((s, i) => (
                  <div key={s.title} className="flex items-start gap-2.5 sm:block">
                    <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full", i === 0 ? "bg-[var(--gold)] text-[#241a0e]" : "bg-[var(--card)] text-[var(--coffee)] border border-[var(--line)]")}>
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
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/account?tab=bookings" className="btn-primary">{t("trackBooking")} <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/" className="btn-outline">{t("home")}</Link>
          </div>
        </div>

        <PaymentModal
          open={payOpen}
          onClose={() => setPayOpen(false)}
          onPaid={() => { setPayOpen(false); setPaid(true); toast("Payment received!"); }}
          amount={success.totalPrice}
          method={paymentMethod}
          bookingId={success.id}
        />
        <PatternDivider />
      </div>
    );
  }

  /* ---------- Sign-in prompt ---------- */
  if (!user) {
    const nextUrl = `/ceremony/book${sp.get("package") ? `?package=${sp.get("package")}` : ""}`;
    const encodedNext = encodeURIComponent(nextUrl);
    return (
      <div className="container-x max-w-md py-16">
        <div className="card overflow-hidden">
          {pkg && (
            <div className="relative h-40">
              <Img src={pkg.image} alt={pkg.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
              <div className="absolute bottom-3 left-5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af37]">You&apos;re booking</p>
                <p className="font-display text-lg font-bold leading-snug">{pick(pkg.name, pkg.nameAm)}</p>
              </div>
              <span className="absolute bottom-3 right-4 rounded-full bg-black/60 px-3 py-1 text-sm font-bold text-white backdrop-blur">
                {etb(pkg.price)}
              </span>
            </div>
          )}
          <div className="p-8 text-center">
            <div className="mx-auto flex items-center justify-center gap-2">
              {["Account", "Event details", "Confirmation"].map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <span className={cx(
                    "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                    i === 0 ? "bg-[var(--gold)] text-[#241a0e]" : "bg-[var(--bg2)] text-[var(--muted)]",
                  )}>
                    <span>{i + 1}</span> {s}
                  </span>
                  {i < 2 && <span className="h-0.5 w-3 bg-[var(--line)]" />}
                </div>
              ))}
            </div>
            <Lock className="mx-auto mt-6 h-9 w-9 text-[var(--gold)]" />
            <h1 className="font-display mt-3 text-2xl font-bold">Sign in to continue</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Sign in or create a free account to complete your booking.
              Your package selection is saved — we&apos;ll bring you right back
              here after you sign in.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={`/login?next=${encodedNext}`} className="btn-primary flex-1">{t("signIn")}</Link>
              <Link href={`/register?next=${encodedNext}`} className="btn-outline flex-1">{t("createAccount")}</Link>
            </div>
            <Link href="/ceremony" className="mt-4 inline-block text-xs font-semibold text-[var(--muted)] hover:text-[var(--gold)]">
              ← Back to packages
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Booking form ---------- */
  return (
    <div>
      <section className="relative overflow-hidden py-14">
        <Img src="/images/package-traditional.jpg" alt="Ethiopian coffee ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/88 via-[#1a0f08]/70 to-[#1a0f08]/45" />
        <div className="container-x relative z-10">
          <span className="tag !text-[#d4af37]">{t("ceremony")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#f7efe2] md:text-4xl">{t("bookCeremony")}</h1>
          <p className="mt-2 text-sm text-[#e8dcc8]">{t("bookingPolicy")}</p>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-3">
        <div className="space-y-7 lg:col-span-2">
          <div className="card p-6">
            <h2 className="font-display mb-4 text-lg font-bold">1 · {t("selectPackage")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {packages.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setPkgId(p.id); setGuests(Math.max(p.baseGuests, Math.min(guests, p.maxGuests))); }}
                  className={cx(
                    "flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                    pkgId === p.id ? "border-[var(--gold)] bg-[var(--gold-soft)]/60" : "border-[var(--line)] hover:border-[var(--gold)]",
                  )}
                >
                  <Img src={p.image} alt={p.name} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  <span>
                    <span className="block text-sm font-bold leading-snug">{pick(p.name, p.nameAm)}</span>
                    <span className="mt-0.5 block text-xs text-[var(--muted)]">
                      {etb(p.price)} · {t("upTo")} {p.maxGuests} {t("guests")}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-5 p-6">
            <h2 className="font-display text-lg font-bold">2 · Event details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("eventType")}>
                <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="input">
                  {EVENT_TYPES.map((e) => (
                    <option key={e.value} value={e.value}>{locale === "am" ? e.am : e.label}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("guestLabel")} hint={pkg ? `${pkg.baseGuests} included · max ${pkg.maxGuests}` : undefined}>
                <input
                  type="number" min={1} max={pkg?.maxGuests ?? 500} value={guests}
                  onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                  className="input"
                />
              </Field>
              <Field label={t("date")} hint={dateBlocked ? "⚠ We are unavailable on this date." : "Book at least one day ahead."}>
                <input
                  type="date" min={tomorrow} value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={cx("input", dateBlocked && "!border-red-500")}
                />
              </Field>
              <Field label={t("time")}>
                <select value={eventTime} onChange={(e) => setEventTime(e.target.value)} className="input">
                  {TIME_SLOTS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <Field label={t("location")}>
              <input
                value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bole, Addis Ababa — behind Edna Mall"
                className="input"
              />
            </Field>
            <Field label={t("specialInstructions")}>
              <textarea
                value={instructions} onChange={(e) => setInstructions(e.target.value)}
                rows={3} placeholder="Seating arrangements, language, dietary notes, parking…"
                className="input"
              />
            </Field>
          </div>

          <div className="card p-6">
            <h2 className="font-display mb-4 text-lg font-bold">3 · {t("optionalServices")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {addons.map((a) => {
                const on = selectedAddons.includes(a.id);
                return (
                  <button
                    key={a.id}
                    onClick={() => setSelectedAddons((prev) => on ? prev.filter((x) => x !== a.id) : [...prev, a.id])}
                    className={cx(
                      "flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors",
                      on ? "border-[var(--gold)] bg-[var(--gold-soft)]/60" : "border-[var(--line)] hover:border-[var(--gold)]",
                    )}
                  >
                    <span>
                      <span className="block text-sm font-bold">{pick(a.name, a.nameAm)}</span>
                      <span className="mt-0.5 block text-xs text-[var(--muted)]">{a.description}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-[var(--gold)]">{etb(a.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          {pkg && (
            <div className="card overflow-hidden">
              <Img src={pkg.image} alt={pkg.name} className="h-40 w-full object-cover" />
              <div className="p-5">
                <h3 className="font-display text-lg font-bold">{pick(pkg.name, pkg.nameAm)}</h3>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[var(--gold)]" /> {pkg.durationMinutes} {t("minutes")}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-[var(--gold)]" /> {guests} {t("guests")}</span>
                </div>
                <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
                  <div className="flex justify-between"><span className="text-[var(--muted)]">Package</span><span className="font-semibold">{etb(pkg.price)}</span></div>
                  <div className="flex justify-between">
                    <span className="text-[var(--muted)]">Extra guests ({extraGuests})</span>
                    <span className="font-semibold">{etb(extrasTotal)}</span>
                  </div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">{t("optionalServices")}</span><span className="font-semibold">{etb(addonsTotal)}</span></div>
                  <div className="flex justify-between border-t border-[var(--line)] pt-3 text-base font-bold">
                    <span>{t("total")}</span><span className="text-[var(--coffee)] dark:text-[var(--gold)]">{etb(total)}</span>
                  </div>
                </div>
                {methods.length > 0 && (
                  <div className="mt-4">
                    <span className="label">{t("paymentMethod")}</span>
                    <div className="space-y-2">
                      {methods.map((m) => (
                        <label key={m.id} className={cx("flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-semibold", paymentMethod === m.id ? "border-[var(--gold)] bg-[var(--gold-soft)]/50" : "border-[var(--line)]")}>
                          <input type="radio" name="pay" checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} className="accent-[var(--gold)]" />
                          <span className="flex-1">{pick(m.name, m.nameAm)}</span>
                          {m.note && <span className="rounded-full bg-[var(--bg2)] px-2 py-0.5 text-[9px] font-bold uppercase text-[var(--muted)]">{m.note}</span>}
                        </label>
                      ))}
                    </div>
                    {paymentMethod !== "cod" && (
                      <p className="mt-2 text-[11px] leading-snug text-[var(--muted)]">
                        You&apos;ll approve the payment securely with a confirmation code right after submitting.
                      </p>
                    )}
                  </div>
                )}
                <button onClick={submit} disabled={!valid || submitting} className="btn-gold mt-5 w-full !py-3.5">
                  <CalendarHeart className="h-4.5 w-4.5" />
                  {submitting ? t("loading") : paymentMethod !== "cod" ? `${t("submitBooking")} & Pay` : t("submitBooking")}
                </button>
                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-[var(--muted)]">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {t("bookingPolicy")}
                </p>
              </div>
            </div>
          )}
          <div className="card flex items-center gap-3 p-4 text-sm">
            <User className="h-5 w-5 shrink-0 text-[var(--gold)]" />
            <p className="text-[var(--muted)]">Booking as <strong className="text-[var(--ink)]">{user.name}</strong>. <Link href="/account?tab=bookings" className="font-semibold text-[var(--gold)] hover:underline">View bookings <ArrowRight className="inline h-3 w-3" /></Link></p>
          </div>
        </aside>
      </div>
      <PatternDivider />
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<Spinner className="py-32" />}>
      <BookingForm />
    </Suspense>
  );
}