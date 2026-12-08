"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Send, MapPin, Phone, Mail, Clock } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { JebenaIcon, PatternDivider } from "@/components/ui";
import type { ContactInfo } from "@/lib/settings";

function Facebook({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.4 21v-7.4h2.5l.4-2.9h-2.9V8.8c0-.8.2-1.4 1.4-1.4h1.6V4.8c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2H7.5v2.9H10V21h3.4z" />
    </svg>
  );
}
function Instagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function Youtube({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8l5.2 3.2L10 15.2z" />
    </svg>
  );
}

export function Footer() {
  const { t } = useLocale();
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [hours, setHours] = useState<{ days: string; hours: string }[]>([]);
  const [methods, setMethods] = useState<{ name: string; enabled: boolean }[]>([]);
  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        setContact(s.contact ?? null);
        setHours(s.workingHours ?? []);
        setMethods(s.paymentMethods ?? []);
      })
      .catch(() => {});
  }, []);
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--bg2)]">
      <PatternDivider />
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--espresso)] text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
              <JebenaIcon className="h-5 w-5" />
            </span>
            <div className="leading-none">
              <p className="font-display text-lg font-bold">Habesha Buna</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--gold)]">ሐበሻ ቡና</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
            Preserving the Ethiopian coffee ceremony — from the roasting pan to
            the blessing of Baraka — while bringing the finest single-origin
            coffee to your door.
          </p>
          <div className="mt-5 flex gap-2">
            {[
              { icon: Facebook, href: contact?.facebook, label: "Facebook" },
              { icon: Instagram, href: contact?.instagram, label: "Instagram" },
              { icon: Send, href: contact?.telegram, label: "Telegram" },
              { icon: Youtube, href: contact?.youtube, label: "YouTube" },
            ].map(({ icon: Icon, href, label }) => (
              <a
                key={label}
                href={href || "#"}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--gold)] hover:text-[var(--gold)]"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="label">{t("home")}</p>
          <ul className="space-y-2.5 text-sm font-medium">
            {[
              { href: "/ceremony", label: t("ceremony") },
              { href: "/shop", label: t("shop") },
              { href: "/about", label: t("about") },
              { href: "/story", label: t("story") },
              { href: "/contact", label: t("contact") },
              { href: "/account", label: t("account") },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-[var(--muted)] transition-colors hover:text-[var(--gold)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label">{t("contact")}</p>
          <ul className="space-y-3 text-sm text-[var(--muted)]">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
              {contact?.address ?? "Bole Road, Addis Ababa, Ethiopia"}
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[var(--gold)]" />
              {contact?.phone ?? "+251 911 234 567"}
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[var(--gold)]" />
              {contact?.email ?? "hello@habeshabuna.com"}
            </li>
          </ul>
        </div>
        <div>
          <p className="label">{t("workingHours")}</p>
          <ul className="space-y-3 text-sm text-[var(--muted)]">
            {hours.map((h) => (
              <li key={h.days} className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
                <span>
                  <span className="block font-semibold text-[var(--ink)]">{h.days}</span>
                  {h.hours}
                </span>
              </li>
            ))}
            {hours.length === 0 && (
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-[var(--gold)]" />
                Mon – Sat · 7:00 AM – 9:00 PM
              </li>
            )}
          </ul>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {(methods.length ? methods : [{ name: "Cash on Delivery", enabled: true }]).map((m) => (
              <span key={m.name} className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--muted)]">
                {m.name}{!m.enabled && " · soon"}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--line)]">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-[var(--muted)] sm:flex-row">
          <p>© {new Date().getFullYear()} Habesha Buna · Addis Ababa, Ethiopia</p>
          <p>Abol · Tona · Baraka — blessings in every cup ☕</p>
        </div>
      </div>
    </footer>
  );
}