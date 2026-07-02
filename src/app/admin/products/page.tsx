import Image from "next/image";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminProducts() {
  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { variants: true }
  });

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold">Products ({products.length})</h2>
      <p className="text-sm text-muted">
        Prices below are auto-calculated from supplier cost + your markup rules on each sync. Set global/per-provider
        markup in the <code className="font-mono">PricingRule</code> table; per-product overrides live on the product row.
      </p>
      <div className="card divide-y divide-line">
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-4 p-4">
            <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-ink">
              {p.imageUrl && <Image src={p.imageUrl} alt={p.title} fill sizes="48px" className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.title}</p>
              <p className="text-xs text-muted">
                {p.providerId} · synced {p.lastSyncedAt ? new Date(p.lastSyncedAt).toLocaleDateString() : "never"} ·{" "}
                {p.variants.length} edition(s)
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="text-muted">cost {formatMoney(p.costPrice, p.currency)}</p>
              <p className="font-bold text-bolt">sell {formatMoney(p.sellPrice, p.currency)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
