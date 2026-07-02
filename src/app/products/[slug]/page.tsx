import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { AddToCartButton } from "@/components/AddToCartButton";

export const dynamic = "force-dynamic";

async function getProduct(slug: string) {
  return prisma.product.findUnique({ where: { slug }, include: { variants: true, category: true } });
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return { title: "Not found" };
  return {
    title: p.title,
    description: p.description.slice(0, 150),
    openGraph: { title: p.title, images: p.imageUrl ? [p.imageUrl] : [] }
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product || !product.active) notFound();

  const gallery = (product.galleryJson as string[] | null) ?? (product.imageUrl ? [product.imageUrl] : []);
  const cheapest = product.variants.length
    ? Math.min(...product.variants.map((v) => v.sellPrice))
    : product.sellPrice;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="grid gap-10 md:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="card relative aspect-[4/3] overflow-hidden">
            {gallery[0] ? (
              <Image src={gallery[0]} alt={product.title} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-muted">No preview</div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {gallery.slice(1, 5).map((g, i) => (
                <div key={i} className="card relative aspect-square overflow-hidden">
                  <Image src={g} alt={`${product.title} ${i + 2}`} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.category && <span className="pill">{product.category.name}</span>}
          <h1 className="mt-3 font-display text-3xl font-bold">{product.title}</h1>
          <p className="mt-2 font-display text-2xl font-bold text-bolt">{formatMoney(cheapest, product.currency)}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-mint">⚡ Instant delivery after payment</p>

          <p className="mt-5 whitespace-pre-line text-white/80">{product.description}</p>

          {/* Variants / editions */}
          <div className="mt-8 space-y-3">
            {product.variants.length === 0 ? (
              <p className="text-muted">No editions available right now.</p>
            ) : (
              product.variants.map((v) => (
                <div key={v.id} className="card flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{v.name}</p>
                    <p className="text-sm text-muted">{v.available ? "Available" : "Out of stock"}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-display font-bold">{formatMoney(v.sellPrice, product.currency)}</span>
                    {v.available && (
                      <AddToCartButton
                        variantId={v.id}
                        title={`${product.title} — ${v.name}`}
                        price={v.sellPrice}
                        image={product.imageUrl ?? undefined}
                      />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
