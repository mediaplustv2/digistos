import Link from "next/link";
import { prisma } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { TrustBadges } from "@/components/TrustBadges";

export const revalidate = 60; // ISR: refresh featured grid every minute

export default async function HomePage() {
  const featured = await prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
    take: 8
  });

  return (
    <>
      {/* HERO — the thesis: instant delivery */}
      <section className="bg-grid border-b border-line/60">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <span className="pill mb-5">⚡ Delivered in seconds, not days</span>
          <h1 className="max-w-3xl font-display text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            Buy a key. Get it <span className="text-bolt">instantly.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Software licenses, game keys, and digital media — sourced from trusted platforms and delivered to your
            inbox and account the moment your payment clears.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary">Browse catalog</Link>
            <Link href="/products?category=software" className="btn-ghost">Explore software</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <TrustBadges />
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-8">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold">Featured</h2>
          <Link href="/products" className="text-sm text-bolt hover:underline">View all →</Link>
        </div>
        {featured.length === 0 ? (
          <div className="card p-10 text-center text-muted">
            No products yet. Run <code className="font-mono text-white">npm run db:seed</code> for demo data, or connect a
            supplier and sync.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} slug={p.slug} title={p.title} imageUrl={p.imageUrl} price={p.sellPrice} currency={p.currency} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
