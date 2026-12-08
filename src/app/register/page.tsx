"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Img, Field, Spinner } from "@/components/ui";

function RegisterForm() {
  const sp = useSearchParams();
  const nextParam = sp.get("next");
  const next = nextParam && nextParam.startsWith("/") ? nextParam : null;
  const router = useRouter();
  const { refresh } = useAuth();
  const { t } = useLocale();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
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
    if (password !== confirm) {
      toast("Passwords do not match.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      await refresh();
      toast(`Welcome to the Buna family, ${data.user.name.split(" ")[0]}!`);
      // Return the customer to where they came from (e.g. their booking).
      router.push(next || "/account");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Registration failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x grid min-h-[80vh] items-stretch py-10 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-l-3xl lg:block">
        <Img src="/images/package-wedding.jpg" alt="Ethiopian celebration" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f08]/85 to-[#1a0f08]/20" />
        <div className="absolute bottom-0 p-10 text-[#f7efe2]">
          <p className="font-display text-3xl font-bold leading-snug">Join the Buna family</p>
          <p className="mt-3 max-w-sm text-sm text-[#e8dcc8]">
            Save addresses, track orders and bookings, collect favorites — and
            enjoy member promo codes.
          </p>
        </div>
      </div>
      <div className="card flex items-center rounded-l-none max-lg:rounded-l-3xl">
        <div className="w-full p-8 md:p-12">
          <span className="tag">{t("register")}</span>
          <h1 className="font-display mt-2 text-3xl font-bold">{t("joinUs")}</h1>
          {continueLabel && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold-soft)]/50 px-3.5 py-2.5 text-xs font-semibold">
              <ArrowLeft className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--gold)]" />
              After creating your account, we&apos;ll take you straight back to {continueLabel}.
            </p>
          )}
          <form onSubmit={submit} className="mt-7 space-y-4">
            <Field label={t("name")}>
              <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Selam Bekele" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("email")}>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
              </Field>
              <Field label={t("phone")}>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="+251 9…" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("password")} hint="At least 8 characters">
                <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
              </Field>
              <Field label={t("confirmPassword")}>
                <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" />
              </Field>
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5">
              <UserPlus className="h-4 w-4" /> {busy ? t("loading") : t("createAccount")}
            </button>
          </form>
          <p className="mt-4 text-sm font-semibold text-[var(--muted)]">
            Already have an account?{" "}
            <Link
              href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
              className="text-[var(--gold)] hover:underline"
            >
              {t("signIn")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<Spinner className="py-32" />}>
      <RegisterForm />
    </Suspense>
  );
}