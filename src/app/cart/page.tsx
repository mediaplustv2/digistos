"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/money";

export default function CartPage() {
  const { items, setQty, remove, subtotal, clear } = useCart();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setError(null);
    if (!email) return setError("Enter the email where we should deliver your items.");
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed");
      window.location.href = data.url; // off to Stripe
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-muted">Find something to download instantly.</p>
        <Link href="/products" className="btn-primary mt-6">Browse catalog</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold">Your cart</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {items.map((l) => (
            <div key={l.variantId} className="card flex items-center gap-4 p-4">
              {l.image && (
                <div className="relative h-16 w-16 overflow-hidden rounded-lg">
                  <Image src={l.image} alt={l.title} fill sizes="64px" className="object-cover" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{l.title}</p>
                <p className="text-sm text-muted">{formatMoney(l.price)}</p>
              </div>
              <input
                type="number"
                min={1}
                value={l.quantity}
                onChange={(e) => setQty(l.variantId, Number(e.target.value))}
                className="input w-16 py-2 text-center"
              />
              <button onClick={() => remove(l.variantId)} className="text-muted hover:text-white">✕</button>
            </div>
          ))}
          <button onClick={clear} className="text-sm text-muted hover:text-white">Clear cart</button>
        </div>

        <div className="card h-fit p-5">
          <div className="flex justify-between text-lg">
            <span>Subtotal</span>
            <span className="font-bold">{formatMoney(subtotal)}</span>
          </div>
          <p className="mt-1 text-xs text-muted">No shipping — digital delivery only.</p>

          <label className="mt-5 block text-sm text-muted">Delivery email</label>
          <input
            className="input mt-1"
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
          <button className="btn-primary mt-4 w-full" onClick={checkout} disabled={loading}>
            {loading ? "Redirecting…" : "Checkout securely"}
          </button>
          <p className="mt-3 text-center text-xs text-muted">🔒 Payments handled by Stripe</p>
        </div>
      </div>
    </div>
  );
}
