"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Star, CheckCircle2, XCircle, Megaphone, Mail } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx, fmtDateTime } from "@/lib/format";
import { Spinner, Modal, Field, Stars, EmptyState } from "@/components/ui";
import type { Promotion, Review, ContactMessage } from "@/lib/types";

export default function AdminMarketing() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"promos" | "reviews" | "messages">("promos");
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ code: "", type: "percent", value: 10, minOrder: 0, active: true });

  const load = useCallback(() => {
    Promise.all([
      fetch("/api/promotions").then((r) => r.json()),
      fetch("/api/reviews?admin=1").then((r) => r.json()),
      fetch("/api/contact").then((r) => r.json()),
    ]).then(([ps, rs, ms]) => {
      setPromos(Array.isArray(ps) ? ps : []);
      setReviews(Array.isArray(rs) ? rs : []);
      setMessages(Array.isArray(ms) ? ms : []);
    }).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const savePromo = async () => {
    const res = await fetch("/api/promotions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, value: Number(form.value), minOrder: Number(form.minOrder) }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Promotion created."); setModal(false); setForm({ code: "", type: "percent", value: 10, minOrder: 0, active: true }); load(); }
  };
  const patchPromo = async (id: string, body: Record<string, unknown>) => {
    await fetch(`/api/promotions?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    load();
  };
  const delPromo = async (id: string) => {
    if (!confirm("Delete this promotion?")) return;
    await fetch(`/api/promotions?id=${id}`, { method: "DELETE" });
    load();
  };
  const patchReview = async (id: string, body: Record<string, unknown>) => {
    await fetch(`/api/reviews?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    toast("Review updated.");
    load();
  };
  const delReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    await fetch(`/api/reviews?id=${id}`, { method: "DELETE" });
    load();
  };
  const handleMsg = async (id: string) => {
    await fetch(`/api/contact?id=${id}`, { method: "PATCH" });
    toast("Marked as handled.");
    load();
  };

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold md:text-3xl">Marketing & Reviews</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Promo codes, customer reviews and support messages</p>
      </div>
      <div className="flex gap-1 rounded-full bg-[var(--bg2)] p-1">
        {([["promos", `Promotions (${promos.length})`], ["reviews", `Reviews (${reviews.length})`], ["messages", `Messages (${messages.filter((m) => !m.handled).length} new)`]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={cx("flex-1 rounded-full px-4 py-2 text-xs font-bold", tab === id ? "bg-[var(--gold)] text-[#241a0e]" : "text-[var(--muted)]")}>
            {label}
          </button>
        ))}
      </div>

      {tab === "promos" && (
        <div className="space-y-4">
          <button onClick={() => setModal(true)} className="btn-primary"><Plus className="h-4 w-4" /> New promotion</button>
          {promos.length === 0 ? <EmptyState icon={Megaphone} title="No promotions yet" /> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {promos.map((p) => (
                <div key={p.id} className={cx("card p-5", !p.active && "opacity-60")}>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-lg font-bold text-[var(--gold)]">{p.code}</p>
                    <button onClick={() => delPromo(p.id)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <p className="mt-1 text-sm font-semibold">
                    {p.type === "percent" ? `${p.value}% off` : `${etb(p.value)} off`}
                    {p.minOrder > 0 && <span className="text-xs font-medium text-[var(--muted)]"> · min order {etb(p.minOrder)}</span>}
                  </p>
                  <button
                    onClick={() => patchPromo(p.id, { active: !p.active })}
                    className={cx("mt-4 rounded-full px-3.5 py-1.5 text-xs font-bold", p.active ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300" : "bg-[var(--bg2)] text-[var(--muted)]")}
                  >
                    {p.active ? "Active — click to pause" : "Paused — click to activate"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 && <EmptyState icon={Star} title="No reviews yet" />}
          {reviews.map((r) => (
            <div key={r.id} className={cx("card p-5", !r.approved && "!border-amber-300/60 dark:!border-amber-500/30")}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{r.authorName} <span className="ml-1 text-xs font-medium text-[var(--muted)]">on {r.productName ?? r.packageName ?? "Habesha Buna"}</span></p>
                  <p className="text-xs text-[var(--muted)]">{fmtDateTime(r.createdAt)}</p>
                </div>
                <Stars value={r.rating} />
                {!r.approved && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">Pending</span>}
              </div>
              <p className="mt-3 text-sm leading-relaxed">{r.comment}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => patchReview(r.id, { approved: !r.approved })} className={cx("btn-outline !py-1.5 text-xs", r.approved ? "!border-amber-300 !text-amber-700" : "!border-green-400 !text-green-600")}>
                  {r.approved ? <><XCircle className="h-3.5 w-3.5" /> Unapprove</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Approve</>}
                </button>
                <button onClick={() => patchReview(r.id, { featured: !r.featured, approved: true })} className={cx("btn-outline !py-1.5 text-xs", r.featured && "!border-[var(--gold)] !text-[var(--gold)]")}>
                  <Star className={cx("h-3.5 w-3.5", r.featured && "fill-[var(--gold)]")} /> {r.featured ? "Featured on homepage" : "Feature on homepage"}
                </button>
                <button onClick={() => delReview(r.id)} className="btn-outline !border-red-300 !py-1.5 text-xs !text-red-500"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "messages" && (
        <div className="space-y-3">
          {messages.length === 0 && <EmptyState icon={Mail} title="No messages yet" />}
          {messages.map((m) => (
            <div key={m.id} className={cx("card p-5", m.handled && "opacity-60")}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{m.name} · <span className="font-medium text-[var(--muted)]">{m.email}{m.phone && ` · ${m.phone}`}</span></p>
                  <p className="text-xs text-[var(--muted)]">{fmtDateTime(m.createdAt)}{m.subject && ` · ${m.subject}`}</p>
                </div>
                {!m.handled ? (
                  <button onClick={() => handleMsg(m.id)} className="btn-outline !py-1.5 text-xs !border-green-400 !text-green-600"><CheckCircle2 className="h-3.5 w-3.5" /> Mark handled</button>
                ) : (
                  <span className="rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-bold uppercase text-green-700 dark:bg-green-500/15 dark:text-green-300">Handled</span>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed">{m.message}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="New promotion">
        <div className="space-y-4">
          <Field label="Code"><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input font-mono uppercase" placeholder="BUNA15" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input">
                <option value="percent">Percent off</option>
                <option value="fixed">Fixed ETB off</option>
              </select>
            </Field>
            <Field label={form.type === "percent" ? "Percent (%)" : "Amount (ETB)"}>
              <input type="number" min={1} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="input" />
            </Field>
          </div>
          <Field label="Minimum order (ETB)"><input type="number" min={0} value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} className="input" /></Field>
          <button onClick={savePromo} disabled={form.code.trim().length < 3} className="btn-primary w-full">Create promotion</button>
        </div>
      </Modal>
    </div>
  );
}