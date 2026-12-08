"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import type { ItemVariation } from "@/db/schema";

export type CartItem = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  qty: number;
  stock: number;
  variation: ItemVariation;
};

export function variationKey(productId: string, v: ItemVariation) {
  return [productId, v.weight ?? "", v.roast ?? "", v.grind ?? "", v.size ?? ""].join("|");
}

export function variationText(v: ItemVariation) {
  return [v.weight, v.roast && `${v.roast} roast`, v.grind, v.size]
    .filter(Boolean)
    .join(" · ");
}

const CartCtx = createContext<{
  items: CartItem[];
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}>({
  items: [], add: () => {}, setQty: () => {}, remove: () => {}, clear: () => {},
  count: 0, subtotal: 0,
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("hb_cart");
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem("hb_cart", JSON.stringify(items));
  }, [items, loaded]);

  const add = (item: Omit<CartItem, "key">) => {
    const key = variationKey(item.productId, item.variation);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, qty: Math.min(i.qty + item.qty, Math.max(1, item.stock)) }
            : i,
        );
      }
      return [...prev, { ...item, key }];
    });
  };
  const setQty = (key: string, qty: number) =>
    setItems((prev) =>
      prev.map((i) =>
        i.key === key ? { ...i, qty: Math.max(1, Math.min(qty, Math.max(1, i.stock))) } : i,
      ),
    );
  const remove = (key: string) => setItems((prev) => prev.filter((i) => i.key !== key));
  const clear = () => setItems([]);
  const { count, subtotal } = useMemo(
    () => ({
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal: items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
    }),
    [items],
  );
  return (
    <CartCtx.Provider value={{ items, add, setQty, remove, clear, count, subtotal }}>
      {children}
    </CartCtx.Provider>
  );
}

export const useCart = () => useContext(CartCtx);

const FavCtx = createContext<{
  favorites: string[];
  toggle: (id: string) => void;
  has: (id: string) => boolean;
}>({ favorites: [], toggle: () => {}, has: () => false });

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("hb_favorites");
      if (raw) setFavorites(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("hb_favorites", JSON.stringify(favorites));
  }, [favorites]);
  const toggle = (id: string) =>
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const has = (id: string) => favorites.includes(id);
  return (
    <FavCtx.Provider value={{ favorites, toggle, has }}>{children}</FavCtx.Provider>
  );
}

export const useFavorites = () => useContext(FavCtx);