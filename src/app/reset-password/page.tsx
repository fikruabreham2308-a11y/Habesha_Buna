"use client";
import { useState } from "react";
import Link from "next/link";
import { KeyRound, MailCheck } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Field } from "@/components/ui";

export default function ResetPasswordPage() {
  const { t } = useLocale();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [issuedToken, setIssuedToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setIssuedToken(data.token);
      setToken(data.token);
      toast("Reset code generated. Enter a new password below.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Request failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const confirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast("Passwords do not match.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Reset failed");
      setDone(true);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Reset failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x max-w-md py-16">
      <div className="card p-8">
        <KeyRound className="h-10 w-10 text-[var(--gold)]" />
        <h1 className="font-display mt-4 text-2xl font-bold">{t("resetPassword")}</h1>
        {done ? (
          <div className="mt-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[var(--green)]">
              <MailCheck className="h-5 w-5" /> Password updated successfully.
            </p>
            <Link href="/login" className="btn-primary mt-6 w-full">{t("signIn")}</Link>
          </div>
        ) : (
          <>
            <form onSubmit={request} className="mt-5 space-y-4">
              <Field label={t("email")}>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
              </Field>
              <button type="submit" disabled={busy} className="btn-outline w-full">
                {busy ? t("loading") : "Send reset code"}
              </button>
            </form>
            {issuedToken && (
              <>
                <div className="mt-5 rounded-xl border border-dashed border-[var(--gold)]/60 bg-[var(--gold-soft)]/40 p-3 text-xs">
                  <p className="font-bold text-[var(--gold)]">Demo mode — no email service configured</p>
                  <p className="mt-1 break-all text-[var(--muted)]">Your reset code: <code className="font-mono">{issuedToken}</code> (pre-filled below)</p>
                </div>
                <form onSubmit={confirmReset} className="mt-5 space-y-4 border-t border-[var(--line)] pt-5">
                  <Field label="Reset code">
                    <input required value={token} onChange={(e) => setToken(e.target.value)} className="input font-mono text-xs" />
                  </Field>
                  <Field label="New password" hint="At least 8 characters">
                    <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
                  </Field>
                  <Field label={t("confirmPassword")}>
                    <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" />
                  </Field>
                  <button type="submit" disabled={busy} className="btn-primary w-full">
                    {busy ? t("loading") : t("resetPassword")}
                  </button>
                </form>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}