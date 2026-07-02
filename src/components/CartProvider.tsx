"use client";
import { createContext, useContext, useEffect, useState } from "react";

export type CartLine = { variantId: string; title: string; price: number; quantity: number; image?: string };

type CartCtx = {
  items: CartLine[];
  add: (line: CartLine) => void;
  remove: (variantId: string) => void;
  setQty: (variantId: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "voltkey_cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const add = (line: CartLine) =>
    setItems((cur) => {
      const found = cur.find((l) => l.variantId === line.variantId);
      if (found) return cur.map((l) => (l.variantId === line.variantId ? { ...l, quantity: l.quantity + line.quantity } : l));
      return [...cur, line];
    });
  const remove = (variantId: string) => setItems((cur) => cur.filter((l) => l.variantId !== variantId));
  const setQty = (variantId: string, qty: number) =>
    setItems((cur) => cur.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, qty) } : l)));
  const clear = () => setItems([]);

  const count = items.reduce((n, l) => n + l.quantity, 0);
  const subtotal = items.reduce((n, l) => n + l.price * l.quantity, 0);

  return <Ctx.Provider value={{ items, add, remove, setQty, clear, count, subtotal }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
