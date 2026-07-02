"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export function Header() {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-bolt text-ink">⚡</span>
          Voltkey
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-white/80 md:flex">
          <Link href="/products" className="hover:text-white">Catalog</Link>
          <Link href="/products?category=software" className="hover:text-white">Software</Link>
          <Link href="/account/orders" className="hover:text-white">My orders</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="hidden text-sm text-white/80 hover:text-white sm:block">Sign in</Link>
          <Link href="/cart" className="btn-ghost relative py-2">
            Cart
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-bolt px-1 text-xs font-bold text-ink">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
