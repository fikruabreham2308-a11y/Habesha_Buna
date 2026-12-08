"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Img, Spinner, Field } from "@/components/ui";

function LoginForm() {
  const sp = useSearchParams();
  const nextParam = sp.get("next");
  const next = nextParam && nextParam.startsWith("/") ? nextParam : null;
  const router = useRouter();
  const { refresh } = useAuth();
  const { t } = useLocale();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const continueLabel = next?.startsWith("/ceremony/book")
    ? "your ceremony booking"
    : next?.startsWith("/checkout")
      ? "checkout"
      : next?.startsWith("/account")
        ? "your account"
        : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Login failed");
      await refresh();
      toast(`${t("welcomeBack")}, ${data.user.name.split(" ")[0]}!`);
      // Return the customer to where they came from (e.g. their booking).
      router.push(next || (data.user.role === "admin" ? "/admin" : "/account"));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Login failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x grid min-h-[80vh] items-stretch gap-0 py-10 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-l-3xl lg:block">
        <Img src="/images/hero.jpg" alt="Ethiopian coffee ceremony" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f08]/85 to-[#1a0f08]/20" />
        <div className="absolute bottom-0 p-10 text-[#f7efe2]">
          <p className="font-display text-3xl font-bold leading-snug">“Buna dabo naw” —<br />coffee is our bread.</p>
          <p className="mt-3 text-sm text-[#e8dcc8]">An Ethiopian proverb</p>
        </div>
      </div>
      <div className="card flex items-center rounded-l-none max-lg:rounded-l-3xl">
        <div className="w-full p-8 md:p-12">
          <span className="tag">{t("login")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold">{t("welcomeBack")}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Sign in to order coffee, book ceremonies and track everything.</p>
          {continueLabel && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold-soft)]/50 px-3.5 py-2.5 text-xs font-semibold">
              <ArrowLeft className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--gold)]" />
              After signing in, we&apos;ll take you straight back to {continueLabel}.
            </p>
          )}
          <form onSubmit={submit} className="mt-7 space-y-5">
            <Field label={t("email")}>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
            </Field>
            <Field label={t("password")}>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
            </Field>
            <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5">
              <LogIn className="h-4 w-4" /> {busy ? t("loading") : t("signIn")}
            </button>
          </form>
          <div className="mt-4 flex justify-between text-sm font-semibold">
            <Link href="/reset-password" className="text-[var(--gold)] hover:underline">{t("forgotPassword")}</Link>
            <Link
              href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
              className="text-[var(--muted)] hover:text-[var(--ink)]"
            >
              {t("createAccount")} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Spinner className="py-32" />}>
      <LoginForm />
    </Suspense>
  );
}