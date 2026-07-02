import Link from "next/link";
import { prisma } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams
}: {
  searchParams: { q?: string; category?: string; sort?: string };
}) {
  const { q, category, sort } = searchParams;

  const orderBy =
    sort === "price_asc" ? { sellPrice: "asc" as const } :
    sort === "price_desc" ? { sellPrice: "desc" as const } :
    { createdAt: "desc" as const };

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
      ...(category ? { category: { slug: category } } : {})
    },
    orderBy,
    take: 60
  });

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold">Catalog</h1>

      {/* Search + filters (GET form keeps it SEO-friendly + shareable) */}
      <form className="mt-6 flex flex-wrap gap-3" action="/products" method="get">
        <input className="input max-w-xs" type="search" name="q" placeholder="Search products…" defaultValue={q} />
        <select className="input max-w-[180px]" name="category" defaultValue={category ?? ""}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select className="input max-w-[180px]" name="sort" defaultValue={sort ?? ""}>
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn-primary" type="submit">Apply</button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/products" className="pill hover:text-white">All</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/products?category=${c.slug}`} className="pill hover:text-white">{c.name}</Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="mt-12 text-muted">No products match. Try a different search.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} slug={p.slug} title={p.title} imageUrl={p.imageUrl} price={p.sellPrice} currency={p.currency} />
          ))}
        </div>
      )}
    </div>
  );
}
