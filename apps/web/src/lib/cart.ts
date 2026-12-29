"use client";

import { useCallback, useEffect, useState } from "react";

export interface CartItem {
  key: string; // `${productId}:${variantIndex}`
  productId: string;
  variantIndex: number;
  variantName: string;
  name: string;
  shopName: string;
  brand: string;
  category: string;
  coverImage: string;
  priceVnd: number;
  originalPriceVnd: number;
  quantity: number;
  maxStock: number;
}

export type NewCartItem = Omit<CartItem, "key" | "quantity">;

const STORAGE_KEY = "skinsense.cart.v1";
const CHANGE_EVENT = "skinsense:cart-changed";

function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Bộ nhớ trình duyệt đầy hoặc bị chặn: bỏ qua, giỏ chỉ giữ trong phiên này.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    setReady(true);
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const addItem = useCallback((item: NewCartItem, quantity = 1) => {
    const current = readCart();
    const key = `${item.productId}:${item.variantIndex}`;
    const max = Math.max(1, item.maxStock);
    const existing = current.find((i) => i.key === key);
    const next = existing
      ? current.map((i) =>
          i.key === key ? { ...i, ...item, key, quantity: Math.min(max, i.quantity + quantity) } : i,
        )
      : [...current, { ...item, key, quantity: Math.min(max, Math.max(1, quantity)) }];
    writeCart(next);
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    const current = readCart();
    if (quantity <= 0) {
      writeCart(current.filter((i) => i.key !== key));
      return;
    }
    writeCart(
      current.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(Math.max(1, i.maxStock), quantity) } : i,
      ),
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    writeCart(readCart().filter((i) => i.key !== key));
  }, []);

  const clear = useCallback(() => writeCart([]), []);

  const count = items.reduce((acc, i) => acc + i.quantity, 0);
  const total = items.reduce((acc, i) => acc + i.priceVnd * i.quantity, 0);

  return { items, ready, count, total, addItem, setQuantity, removeItem, clear };
}
/** Current photo per product id, so a cart saved before the shop uploaded its photo still shows the real one. */
export function useLiveCoverImages() {
  const [covers, setCovers] = useState<Record<string, string>>({});
  useEffect(() => {
    fetch("/api/admin/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d?.ok || !Array.isArray(d.products)) return;
        const next: Record<string, string> = {};
        for (const p of d.products as { id: string; coverImage?: string; images?: string[] }[]) {
          const url = p.coverImage || p.images?.[0];
          if (url) next[p.id] = url;
        }
        setCovers(next);
      })
      .catch(() => {});
  }, []);
  return (id: string, saved: string) => covers[id] ?? saved;
}
