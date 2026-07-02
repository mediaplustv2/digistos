import Link from "next/link";
import { prisma } from "@/lib/db";
import { SyncButton } from "@/components/SyncButton";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const [products, orders, paid, failedFulfillments, revenue] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ["PAID", "FULFILLED", "PARTIAL"] } } }),
    prisma.fulfillment.count({ where: { status: "FAILED" } }),
    prisma.order.aggregate({ _sum: { total: true }, where: { paidAt: { not: null } } })
  ]);

  const recent = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 });

  const stats = [
    { label: "Products", value: products },
    { label: "Orders", value: orders },
    { label: "Paid orders", value: paid },
    { label: "Revenue", value: formatMoney(revenue._sum.total ?? 0) },
    { label: "Failed deliveries", value: failedFulfillments, alert: failedFulfillments > 0 }
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Overview</h2>
        <SyncButton />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className={`card p-4 ${s.alert ? "border-red-500/50" : ""}`}>
            <p className="text-sm text-muted">{s.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold ${s.alert ? "text-red-400" : ""}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Recent orders</h3>
          <Link href="/admin/orders" className="text-sm text-bolt hover:underline">All orders →</Link>
        </div>
        <div className="card divide-y divide-line">
          {recent.map((o) => (
            <Link key={o.id} href={`/order/${o.id}`} className="flex items-center justify-between p-4 hover:bg-white/5">
              <span>{o.number} · {o.email}</span>
              <span className="flex items-center gap-3">
                <span className="pill">{o.status}</span>
                <span className="font-medium">{formatMoney(o.total, o.currency)}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
