"use client";
import { useEffect, useState } from "react";
import { MapPin, Phone, Mail, Clock, Send, MessageSquareHeart } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Field, Reveal, PatternDivider, Img } from "@/components/ui";
import type { ContactInfo } from "@/lib/settings";

export default function ContactPage() {
  const { t } = useLocale();
  const { toast } = useToast();
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [hours, setHours] = useState<{ days: string; hours: string }[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => { setContact(s.contact ?? null); setHours(s.workingHours ?? []); })
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to send");
      toast("Message sent! We will reply within one business day.");
      setName(""); setEmail(""); setPhone(""); setSubject(""); setMessage("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to send", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <section className="relative overflow-hidden py-20">
        <Img src="/images/sini.jpg" alt="Traditional Ethiopian sini cups" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f08]/88 via-[#1a0f08]/70 to-[#1a0f08]/45" />
        <div className="container-x relative z-10">
          <span className="tag !text-[#d4af37]">{t("contact")}</span>
          <h1 className="font-display mt-3 text-4xl font-bold text-[#f7efe2] md:text-5xl">{t("contactUs")}</h1>
          <p className="mt-3 max-w-xl text-[15px] text-[#e8dcc8]">
            Questions about a ceremony, a delivery or a gift? Call, visit our
            roastery on Bole Road, or send a message below.
          </p>
        </div>
        <div className="pattern-strip absolute bottom-0 left-0 right-0" aria-hidden />
      </section>
      <div className="container-x grid gap-10 py-12 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {[
            { icon: MapPin, title: "Visit us", lines: [contact?.address ?? "Bole Road, Addis Ababa, Ethiopia", "Roastery & ceremony showroom"] },
            { icon: Phone, title: "Call us", lines: [contact?.phone ?? "+251 911 234 567", "Amharic · English spoken"] },
            { icon: Mail, title: "Email", lines: [contact?.email ?? "hello@habeshabuna.com", "Replies within one business day"] },
          ].map((c, i) => (
            <Reveal key={c.title} delay={i * 80}>
              <div className="card flex items-start gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--gold-soft)] text-[var(--coffee)]">
                  <c.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-[16px] font-bold">{c.title}</h3>
                  <p className="mt-1 text-sm font-semibold">{c.lines[0]}</p>
                  <p className="text-xs text-[var(--muted)]">{c.lines[1]}</p>
                </div>
              </div>
            </Reveal>
          ))}
          <Reveal delay={240}>
            <div className="card p-5">
              <h3 className="font-display flex items-center gap-2 text-[16px] font-bold">
                <Clock className="h-4.5 w-4.5 text-[var(--gold)]" /> {t("workingHours")}
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {hours.map((h) => (
                  <li key={h.days} className="flex justify-between gap-4">
                    <span className="font-semibold">{h.days}</span>
                    <span className="text-[var(--muted)]">{h.hours}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
        <div className="lg:col-span-3">
          <Reveal delay={100}>
            <form onSubmit={submit} className="card space-y-5 p-7">
              <h2 className="font-display flex items-center gap-2.5 text-xl font-bold">
                <MessageSquareHeart className="h-5.5 w-5.5 text-[var(--gold)]" /> {t("sendMessage")}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={t("name")}>
                  <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input" />
                </Field>
                <Field label={t("email")}>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
                </Field>
                <Field label={t("phone")}>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="+251 …" />
                </Field>
                <Field label="Subject">
                  <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input" placeholder="Booking question…" />
                </Field>
              </div>
              <Field label="Message">
                <textarea required minLength={10} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="input" placeholder="Tell us about your event or order…" />
              </Field>
              <button type="submit" disabled={busy} className="btn-primary !px-8">
                <Send className="h-4 w-4" /> {busy ? t("loading") : t("submit")}
              </button>
            </form>
          </Reveal>
        </div>
      </div>
      <PatternDivider />
    </div>
  );
}