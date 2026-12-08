"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Star, Upload, Clock, Users, Sparkles } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx } from "@/lib/format";
import { Img, Spinner, Modal, Field, EmptyState } from "@/components/ui";
import type { Package, Addon } from "@/lib/types";

type FormState = {
  name: string; nameAm: string; price: number; durationMinutes: number;
  baseGuests: number; maxGuests: number; extraGuestFee: number; image: string;
  description: string; servicesText: string; featured: boolean; active: boolean;
};
const EMPTY: FormState = {
  name: "", nameAm: "", price: 0, durationMinutes: 90, baseGuests: 6,
  maxGuests: 20, extraGuestFee: 0, image: "", description: "",
  servicesText: "", featured: false, active: true,
};

export default function AdminPackages() {
  const { toast } = useToast();
  const [packages, setPackages] = useState<Package[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [addonModal, setAddonModal] = useState(false);
  const [addonEditing, setAddonEditing] = useState<Addon | null>(null);
  const [addonForm, setAddonForm] = useState({ name: "", nameAm: "", description: "", price: 0, active: true });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    Promise.all([
      fetch("/api/packages?all=1").then((r) => r.json()),
      fetch("/api/addons?all=1").then((r) => r.json()),
    ]).then(([ps, as]) => {
      setPackages(Array.isArray(ps) ? ps : []);
      setAddons(Array.isArray(as) ? as : []);
    }).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const open = (p?: Package) => {
    setEditingId(p?.id ?? null);
    setForm(p ? {
      name: p.name, nameAm: p.nameAm, price: p.price,
      durationMinutes: p.durationMinutes, baseGuests: p.baseGuests,
      maxGuests: p.maxGuests, extraGuestFee: p.extraGuestFee, image: p.image,
      description: p.description, servicesText: p.services.join("\n"),
      featured: p.featured, active: p.active,
    } : EMPTY);
    setModal(true);
  };

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    setBusy(true);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      setForm((f) => ({ ...f, image: data.url }));
      toast("Image uploaded.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    const payload = {
      name: form.name, nameAm: form.nameAm, price: Number(form.price),
      durationMinutes: Number(form.durationMinutes), baseGuests: Number(form.baseGuests),
      maxGuests: Number(form.maxGuests), extraGuestFee: Number(form.extraGuestFee),
      image: form.image, description: form.description,
      services: form.servicesText.split("\n").map((s) => s.trim()).filter(Boolean),
      featured: form.featured, active: form.active,
    };
    try {
      const res = await fetch(editingId ? `/api/packages/${editingId}` : "/api/packages", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast(editingId ? "Package updated." : "Package created.");
      setModal(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/packages/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete this package?")) return;
    await fetch(`/api/packages/${id}`, { method: "DELETE" });
    toast("Package deleted.");
    load();
  };

  const openAddon = (a?: Addon) => {
    setAddonEditing(a ?? null);
    setAddonForm(a ? { name: a.name, nameAm: a.nameAm, description: a.description, price: a.price, active: a.active } : { name: "", nameAm: "", description: "", price: 0, active: true });
    setAddonModal(true);
  };
  const saveAddon = async () => {
    const res = await fetch(addonEditing ? `/api/addons?id=${addonEditing.id}` : "/api/addons", {
      method: addonEditing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...addonForm, price: Number(addonForm.price) }),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Service saved."); setAddonModal(false); load(); }
  };
  const delAddon = async (id: string) => {
    if (!confirm("Delete this add-on service?")) return;
    await fetch(`/api/addons?id=${id}`, { method: "DELETE" });
    load();
  };

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">Ceremony Packages</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Packages, pricing, guest limits and optional services</p>
        </div>
        <button onClick={() => open()} className="btn-primary"><Plus className="h-4 w-4" /> New package</button>
      </div>

      {packages.length === 0 ? (
        <EmptyState icon={Sparkles} title="No packages yet" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {packages.map((p) => (
            <div key={p.id} className={cx("card overflow-hidden", !p.active && "opacity-60")}>
              <div className="relative h-40">
                <Img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                <div className="absolute right-3 top-3 flex gap-1.5">
                  <button onClick={() => patch(p.id, { featured: !p.featured })} className="grid h-8 w-8 place-items-center rounded-full bg-black/50 backdrop-blur" aria-label="Toggle featured">
                    <Star className={cx("h-4 w-4", p.featured ? "fill-[var(--gold)] text-[var(--gold)]" : "text-white")} />
                  </button>
                  <button onClick={() => open(p)} className="grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => del(p.id)} className="grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:text-red-400" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-sm font-bold text-white backdrop-blur">{etb(p.price)}</span>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[16px] font-bold">{p.name}</h3>
                    <p className="text-xs text-[var(--muted)]">{p.nameAm}</p>
                  </div>
                  <button
                    onClick={() => patch(p.id, { active: !p.active })}
                    className={cx("relative h-6 w-11 shrink-0 rounded-full transition-colors", p.active ? "bg-[var(--green)]" : "bg-[var(--line)]")}
                    aria-label="Toggle availability"
                  >
                    <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", p.active ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[var(--gold)]" /> {p.durationMinutes} min</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-[var(--gold)]" /> {p.baseGuests}–{p.maxGuests} guests</span>
                  <span>+{etb(p.extraGuestFee)}/extra guest</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-[var(--muted)]">{p.services.join(" · ")}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Optional services & decorations</h2>
          <button onClick={() => openAddon()} className="btn-outline !py-2 text-xs"><Plus className="h-3.5 w-3.5" /> Add service</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {addons.map((a) => (
            <div key={a.id} className={cx("flex items-start justify-between gap-3 rounded-xl border border-[var(--line)] p-4", !a.active && "opacity-55")}>
              <div>
                <p className="text-sm font-bold">{a.name} <span className="text-[var(--gold)]">· {etb(a.price)}</span></p>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{a.description}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => openAddon(a)} className="grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]" aria-label="Edit"><Pencil className="h-3 w-3" /></button>
                <button onClick={() => delAddon(a.id)} className="grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label="Delete"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editingId ? "Edit package" : "New package"} wide>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (English)"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></Field>
          <Field label="Name (Amharic)"><input value={form.nameAm} onChange={(e) => setForm({ ...form, nameAm: e.target.value })} className="input" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (ETB)"><input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="input" /></Field>
            <Field label="Duration (min)"><input type="number" min={15} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="input" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Base guests"><input type="number" min={1} value={form.baseGuests} onChange={(e) => setForm({ ...form, baseGuests: Number(e.target.value) })} className="input" /></Field>
            <Field label="Max guests"><input type="number" min={1} value={form.maxGuests} onChange={(e) => setForm({ ...form, maxGuests: Number(e.target.value) })} className="input" /></Field>
            <Field label="Extra guest fee"><input type="number" min={0} value={form.extraGuestFee} onChange={(e) => setForm({ ...form, extraGuestFee: Number(e.target.value) })} className="input" /></Field>
          </div>
          <div className="sm:col-span-2">
            <span className="label">Image</span>
            <div className="flex items-center gap-3">
              {form.image && <Img src={form.image} alt="Preview" className="h-16 w-16 rounded-xl object-cover" />}
              <input value={form.image.startsWith("data:") ? "(uploaded image)" : form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="input flex-1" />
              <label className="btn-outline shrink-0 cursor-pointer !py-2.5 text-xs">
                <Upload className="h-4 w-4" /> Upload
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description"><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Included services" hint="One per line">
              <textarea rows={4} value={form.servicesText} onChange={(e) => setForm({ ...form, servicesText: e.target.value })} className="input" />
            </Field>
          </div>
          <div className="flex gap-6 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Featured</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Available for booking</label>
          </div>
        </div>
        <button onClick={save} disabled={busy || form.name.trim().length < 2} className="btn-primary mt-5 w-full">{busy ? "Saving…" : "Save package"}</button>
      </Modal>

      <Modal open={addonModal} onClose={() => setAddonModal(false)} title={addonEditing ? "Edit service" : "New service"}>
        <div className="space-y-4">
          <Field label="Name (English)"><input value={addonForm.name} onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })} className="input" /></Field>
          <Field label="Name (Amharic)"><input value={addonForm.nameAm} onChange={(e) => setAddonForm({ ...addonForm, nameAm: e.target.value })} className="input" /></Field>
          <Field label="Price (ETB)"><input type="number" min={0} value={addonForm.price} onChange={(e) => setAddonForm({ ...addonForm, price: Number(e.target.value) })} className="input" /></Field>
          <Field label="Description"><textarea rows={2} value={addonForm.description} onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })} className="input" /></Field>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={addonForm.active} onChange={(e) => setAddonForm({ ...addonForm, active: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Active</label>
          <button onClick={saveAddon} className="btn-primary w-full">Save service</button>
        </div>
      </Modal>
    </div>
  );
}