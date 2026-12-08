"use client";
import { useState } from "react";
import {
  Smartphone, ShieldCheck, CheckCircle2, Loader2, Lock, X, Send,
} from "lucide-react";
import { useToast } from "@/lib/toast";
import { useAuth } from "@/lib/auth-context";
import { etb, cx } from "@/lib/format";
import { JebenaIcon } from "@/components/ui";

const METHOD_NAMES: Record<string, string> = {
  telebirr: "telebirr",
  cbebirr: "CBE Birr",
};

export function PaymentModal({
  open,
  onClose,
  onPaid,
  amount,
  method,
  orderId,
  bookingId,
}: {
  open: boolean;
  onClose: () => void;
  onPaid: () => void;
  amount: number;
  method: string;
  orderId?: string;
  bookingId?: string;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState<"request" | "verify" | "done">("request");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const name = METHOD_NAMES[method] ?? method;

  if (!open) return null;

  const initiate = async () => {
    if (phone.trim().length < 9) {
      toast("Enter the phone number registered with your wallet.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/payments?action=initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, bookingId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Payment request failed");
      setReference(data.reference);
      setDemoCode(data.demoCode);
      setStep("verify");
      toast(`Payment request sent to ${phone}.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Payment request failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (code.trim() !== demoCode) {
      toast("Incorrect confirmation code. Check the code shown below.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/payments?action=confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, bookingId, reference }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Payment failed");
      setStep("done");
      setTimeout(onPaid, 1400);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Payment failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={step === "done" ? undefined : onClose} />
      <div className="relative w-full max-w-sm overflow-hidden rounded-t-3xl border border-[var(--line)] bg-[var(--card)] shadow-2xl sm:m-4 sm:rounded-3xl">
        {/* Brand header */}
        <div className="relative bg-gradient-to-br from-[#2b1a12] to-[#4a2f1d] px-6 py-5 text-[#f3eadc]">
          <div className="pattern-strip absolute left-0 right-0 top-0 opacity-60" aria-hidden />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#d4af37] text-[#241a0e]">
                <JebenaIcon className="h-4.5 w-4.5" />
              </span>
              <div className="leading-tight">
                <p className="text-sm font-bold">Habesha Buna</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Secure checkout</p>
              </div>
            </div>
            {step !== "done" && (
              <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Pay later">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#b29e8a]">Amount due</p>
              <p className="font-display text-3xl font-bold text-[#d4af37]">{etb(amount)}</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">
              <Smartphone className="h-3.5 w-3.5 text-[#d4af37]" /> {name}
            </span>
          </div>
        </div>

        <div className="p-6">
          {/* Steps */}
          <div className="mb-5 flex items-center justify-center gap-2">
            {["Request", "Confirm", "Paid"].map((s, i) => {
              const idx = step === "request" ? 0 : step === "verify" ? 1 : 2;
              return (
                <div key={s} className="flex items-center gap-2">
                  <span className={cx(
                    "flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                    i <= idx ? "bg-[var(--gold)] text-[#241a0e]" : "bg-[var(--bg2)] text-[var(--muted)]",
                  )}>
                    {i < idx ? <CheckCircle2 className="h-3 w-3" /> : i + 1} {s}
                  </span>
                  {i < 2 && <span className="h-0.5 w-3 bg-[var(--line)]" />}
                </div>
              );
            })}
          </div>

          {step === "request" && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[var(--muted)]">
                Enter your <strong className="text-[var(--ink)]">{name}</strong> phone
                number. We&apos;ll send a payment request to your wallet app.
              </p>
              <div>
                <span className="label">Wallet phone number</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 9…"
                  className="input !py-3 text-center text-lg font-bold tracking-wide"
                />
              </div>
              <button onClick={initiate} disabled={busy} className="btn-gold w-full !py-3.5">
                {busy ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Send className="h-4.5 w-4.5" />}
                {busy ? "Sending request…" : `Send payment request · ${etb(amount)}`}
              </button>
              <button onClick={onClose} className="w-full text-center text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]">
                Pay later instead
              </button>
            </div>
          )}

          {step === "verify" && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[var(--muted)]">
                A request was sent to <strong className="text-[var(--ink)]">{phone}</strong>.
                Enter the 6-digit confirmation code to approve the payment.
              </p>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                inputMode="numeric"
                className="input !py-3 text-center font-mono text-2xl font-bold tracking-[0.5em]"
                aria-label="Confirmation code"
              />
              <div className="rounded-xl border border-dashed border-[var(--gold)]/60 bg-[var(--gold-soft)]/50 p-3 text-center text-xs">
                <p className="font-bold uppercase tracking-widest text-[var(--gold)]">Sandbox mode</p>
                <p className="mt-1 text-[var(--muted)]">
                  No real charge. Your confirmation code is{" "}
                  <code className="font-mono text-sm font-bold text-[var(--ink)]">{demoCode}</code>
                </p>
              </div>
              <button onClick={confirm} disabled={busy || code.length !== 6} className="btn-gold w-full !py-3.5">
                {busy ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Lock className="h-4.5 w-4.5" />}
                {busy ? "Processing…" : `Pay ${etb(amount)}`}
              </button>
              <button onClick={onClose} className="w-full text-center text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]">
                Cancel — pay later
              </button>
            </div>
          )}

          {step === "done" && (
            <div className="py-4 text-center">
              <span className="mx-auto grid h-16 w-16 animate-fade-up place-items-center rounded-full bg-green-100 dark:bg-green-500/15">
                <CheckCircle2 className="h-9 w-9 text-[var(--green)]" />
              </span>
              <h3 className="font-display mt-4 text-xl font-bold">Payment received!</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {etb(amount)} paid via {name}
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--muted)]">Ref {reference}</p>
            </div>
          )}

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--gold)]" /> Encrypted sandbox checkout
          </p>
        </div>
      </div>
    </div>
  );
}

export function PayNowButton({
  orderId,
  bookingId,
  amount,
  method,
  onPaid,
  small,
}: {
  orderId?: string;
  bookingId?: string;
  amount: number;
  method: string;
  onPaid?: () => void;
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cx("btn-gold", small && "!px-4 !py-2 text-xs")}
      >
        <Smartphone className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
        Pay now · {etb(amount)}
      </button>
      <PaymentModal
        open={open}
        onClose={() => setOpen(false)}
        onPaid={() => {
          setOpen(false);
          onPaid?.();
        }}
        amount={amount}
        method={method}
        orderId={orderId}
        bookingId={bookingId}
      />
    </>
  );
}