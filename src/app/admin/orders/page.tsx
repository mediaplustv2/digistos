import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ReissueButton } from "@/components/ReissueButton";

export const dynamic = "force-dynamic";

export default async function AdminOrders() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: { include: { fulfillment: true } } }
  });

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold">Orders</h2>
      {orders.map((o) => (
        <div key={o.id} className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{o.number} <span className="pill ml-2">{o.status}</span></p>
              <p className="text-sm text-muted">{o.email} · {new Date(o.createdAt).toLocaleString()}</p>
            </div>
            <p className="font-bold">{formatMoney(o.total, o.currency)}</p>
          </div>
          <div className="mt-3 space-y-2">
            {o.items.map((it) => (
              <div key={it.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span>{it.titleSnapshot}</span>
                <span className="flex items-center gap-3">
                  <span className={it.fulfillment?.status === "FAILED" ? "text-red-400" : "text-muted"}>
                    {it.fulfillment?.status ?? "PENDING"}
                  </span>
                  {it.fulfillment && it.fulfillment.status !== "DELIVERED" && (
                    <ReissueButton fulfillmentId={it.fulfillment.id} />
                  )}
                </span>
              </div>
            ))}
          </div>
          {o.items.some((i) => i.fulfillment?.lastError) && (
            <details className="mt-2 text-xs text-muted">
              <summary>Last error</summary>
              <pre className="mt-1 whitespace-pre-wrap">{o.items.map((i) => i.fulfillment?.lastError).filter(Boolean).join("\n")}</pre>
            </details>
          )}
        </div>
      ))}
    </div>
  );
}
