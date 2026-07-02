import Link from "next/link";
import Image from "next/image";
import { formatMoney } from "@/lib/money";

export function ProductCard({
  slug,
  title,
  imageUrl,
  price,
  currency
}: {
  slug: string;
  title: string;
  imageUrl?: string | null;
  price: number;
  currency: string;
}) {
  return (
    <Link href={`/products/${slug}`} className="card group overflow-hidden transition hover:shadow-glow">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width:768px) 50vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-muted">No preview</div>
        )}
        <span className="pill absolute left-3 top-3 bg-ink/70">⚡ Instant</span>
      </div>
      <div className="p-4">
        <p className="line-clamp-2 min-h-[2.5rem] font-medium">{title}</p>
        <p className="mt-2 font-display text-lg font-bold text-bolt">{formatMoney(price, currency)}</p>
      </div>
    </Link>
  );
}
