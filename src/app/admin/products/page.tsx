"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Star, Search, Upload, Tags, Package } from "lucide-react";
import { useToast } from "@/lib/toast";
import { etb, cx } from "@/lib/format";
import { Img, Spinner, Modal, Field, EmptyState } from "@/components/ui";
import type { ProductWithMeta, Category } from "@/lib/types";

type FormState = {
  name: string; nameAm: string; categoryId: string; price: number; stock: number;
  image: string; description: string; origin: string; tastingNotes: string;
  featured: boolean; active: boolean;
  weightsText: string; roastsText: string; grindsText: string; sizesText: string;
};
const EMPTY: FormState = {
  name: "", nameAm: "", categoryId: "", price: 0, stock: 0, image: "",
  description: "", origin: "", tastingNotes: "", featured: false, active: true,
  weightsText: "", roastsText: "", grindsText: "", sizesText: "",
};

function parseWeights(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [label, price] = l.split(":");
    return { label: label.trim(), price: Math.max(0, parseInt(price ?? "0", 10) || 0) };
  });
}
const parseList = (t: string) => t.split(",").map((s) => s.trim()).filter(Boolean);

export default function AdminProducts() {
  const { toast } = useToast();
  const [products, setProducts] = useState<ProductWithMeta[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modal, setModal] = useState(false);
  const [catModal, setCatModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", nameAm: "" });

  const load = useCallback(() => {
    Promise.all([
      fetch("/api/products?all=1").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ]).then(([ps, cs]) => {
      setProducts(Array.isArray(ps) ? ps : []);
      setCategories(Array.isArray(cs) ? cs : []);
    }).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const open = (p?: ProductWithMeta) => {
    setEditingId(p?.id ?? null);
    setForm(p ? {
      name: p.name, nameAm: p.nameAm, categoryId: p.categoryId ?? "",
      price: p.price, stock: p.stock, image: p.image, description: p.description,
      origin: p.origin, tastingNotes: p.tastingNotes, featured: p.featured, active: p.active,
      weightsText: p.options.weights.map((w) => `${w.label}:${w.price}`).join("\n"),
      roastsText: p.options.roasts.join(", "), grindsText: p.options.grinds.join(", "),
      sizesText: p.options.sizes.join(", "),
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
      name: form.name, nameAm: form.nameAm,
      categoryId: form.categoryId || null,
      price: Number(form.price), stock: Number(form.stock), image: form.image,
      description: form.description, origin: form.origin, tastingNotes: form.tastingNotes,
      featured: form.featured, active: form.active,
      options: {
        weights: parseWeights(form.weightsText),
        roasts: parseList(form.roastsText),
        grinds: parseList(form.grindsText),
        sizes: parseList(form.sizesText),
      },
    };
    try {
      const res = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast(editingId ? "Product updated." : "Product created.");
      setModal(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (res.ok) load();
    else toast("Update failed", "error");
  };
  const del = async (id: string) => {
    if (!confirm("Delete this product? Past orders keep their records.")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    toast("Product deleted.");
    load();
  };
  const addCategory = async () => {
    const res = await fetch("/api/categories", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newCat),
    });
    const data = await res.json();
    if (!res.ok) toast(data.error ?? "Failed", "error");
    else { toast("Category added."); setNewCat({ name: "", nameAm: "" }); load(); }
  };
  const delCategory = async (id: string) => {
    if (!confirm("Delete this category? Products will become uncategorized.")) return;
    await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
    load();
  };

  const filtered = products.filter((p) =>
    (catFilter === "all" || p.categorySlug === catFilter) &&
    (!q || p.name.toLowerCase().includes(q.toLowerCase())),
  );

  if (loading) return <Spinner className="py-32" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold md:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{products.length} products · manage catalog, prices and stock</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setCatModal(true)} className="btn-outline"><Tags className="h-4 w-4" /> Categories</button>
          <button onClick={() => open()} className="btn-primary"><Plus className="h-4 w-4" /> New product</button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input !pl-10" />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="input sm:w-64">
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Package} title="No products found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--bg2)]/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Img src={p.image} alt={p.name} className="h-11 w-11 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="max-w-56 truncate font-semibold">{p.name}</p>
                        <p className="max-w-56 truncate text-xs text-[var(--muted)]">{p.nameAm}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[var(--muted)]">{p.category ?? "—"}</td>
                  <td className="px-4 py-3 font-bold">{etb(p.price)}</td>
                  <td className="px-4 py-3">
                    <span className={cx("rounded-full px-2.5 py-1 text-xs font-bold", p.stock === 0 ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : p.stock < 15 ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" : "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300")}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => patch(p.id, { featured: !p.featured })} aria-label="Toggle featured">
                      <Star className={cx("h-4.5 w-4.5", p.featured ? "fill-[var(--gold)] text-[var(--gold)]" : "text-[var(--line)]")} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => patch(p.id, { active: !p.active })}
                      className={cx("relative h-6 w-11 rounded-full transition-colors", p.active ? "bg-[var(--green)]" : "bg-[var(--line)]")}
                      aria-label="Toggle active"
                    >
                      <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", p.active ? "left-[22px]" : "left-0.5")} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => open(p)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--bg2)] hover:text-[var(--ink)]" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => del(p.id)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editingId ? "Edit product" : "New product"} wide>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (English)"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></Field>
          <Field label="Name (Amharic)"><input value={form.nameAm} onChange={(e) => setForm({ ...form, nameAm: e.target.value })} className="input" /></Field>
          <Field label="Category">
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input">
              <option value="">Uncategorized</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Base price (ETB)"><input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="input" /></Field>
            <Field label="Stock"><input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="input" /></Field>
          </div>
          <div className="sm:col-span-2">
            <span className="label">Image</span>
            <div className="flex items-center gap-3">
              {form.image && <Img src={form.image} alt="Preview" className="h-16 w-16 rounded-xl object-cover" />}
              <input value={form.image.startsWith("data:") ? "(uploaded image)" : form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/images/… or https://…" className="input flex-1" />
              <label className="btn-outline shrink-0 cursor-pointer !py-2.5 text-xs">
                <Upload className="h-4 w-4" /> Upload
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description"><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" /></Field>
          </div>
          <Field label="Origin"><input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="input" placeholder="Yirgacheffe, Gedeo Zone" /></Field>
          <Field label="Tasting notes"><input value={form.tastingNotes} onChange={(e) => setForm({ ...form, tastingNotes: e.target.value })} className="input" placeholder="Jasmine, citrus…" /></Field>
          <Field label="Weight / size options" hint="One per line as Label:Price — e.g. 500g:950">
            <textarea rows={3} value={form.weightsText} onChange={(e) => setForm({ ...form, weightsText: e.target.value })} className="input font-mono text-xs" placeholder={"250g:520\n500g:950"} />
          </Field>
          <div className="space-y-4">
            <Field label="Roast levels" hint="Comma separated"><input value={form.roastsText} onChange={(e) => setForm({ ...form, roastsText: e.target.value })} className="input" placeholder="Light, Medium, Dark" /></Field>
            <Field label="Grind options" hint="Comma separated"><input value={form.grindsText} onChange={(e) => setForm({ ...form, grindsText: e.target.value })} className="input" placeholder="Whole Bean, Jebena Fine" /></Field>
            <Field label="Sizes" hint="Comma separated"><input value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })} className="input" /></Field>
          </div>
          <div className="flex gap-6 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Featured</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[var(--gold)]" /> Active (visible in shop)</label>
          </div>
        </div>
        <button onClick={save} disabled={busy || form.name.trim().length < 2} className="btn-primary mt-5 w-full">{busy ? "Saving…" : "Save product"}</button>
      </Modal>

      <Modal open={catModal} onClose={() => setCatModal(false)} title="Manage categories">
        <div className="space-y-2">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-3.5 py-2.5">
              <div>
                <p className="text-sm font-bold">{c.name}</p>
                <p className="text-xs text-[var(--muted)]">{c.nameAm} · /{c.slug}</p>
              </div>
              <button onClick={() => delCategory(c.id)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] hover:text-red-500" aria-label="Delete category"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-3 border-t border-[var(--line)] pt-4">
          <p className="label">Add category</p>
          <input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="English name" className="input" />
          <input value={newCat.nameAm} onChange={(e) => setNewCat({ ...newCat, nameAm: e.target.value })} placeholder="Amharic name" className="input" />
          <button onClick={addCategory} disabled={newCat.name.trim().length < 2} className="btn-primary w-full"><Plus className="h-4 w-4" /> Add</button>
        </div>
      </Modal>
    </div>
  );
}