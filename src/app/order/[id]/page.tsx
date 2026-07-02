import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { decrypt, randomToken } from "@/lib/crypto";
import { formatMoney } from "@/lib/money";
import { RevealItem } from "@/components/RevealItem";
import { OrderAutoRefresh } from "@/components/OrderAutoRefresh";

export const dynamic = "force-dynamic";

// Build a safe, ready-to-render view of each purchased item.
async function buildItems(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { fulfillment: true, variant: { include: { product: true } } } } }
  });
  if (!order) return null;

  const items = await Promise.all(
    order.items.map(async (it) => {
      const f = it.fulfillment;
      let value: string | null = null;
      let downloadUrl: string | null = null;
      let accessUrl: string | null = null;

      if (f?.status === "DELIVERED" && f.encryptedPayload) {
        try {
          const payload = JSON.parse(decrypt(f.encryptedPayload)) as {
            licenseKey?: string;
            accessUrl?: string;
            meta?: Record<string, unknown>;
          };
          value = payload.licenseKey ?? null;
          accessUrl = payload.accessUrl ?? null;
        } catch {}
      }

      if (f?.status === "DELIVERED" && f.itemType === "DOWNLOAD") {
        // Reuse an existing valid token or mint a fresh one.
        let tok = await prisma.downloadToken.findFirst({
          where: { fulfillmentId: f.id, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" }
        });
        if (!tok || tok.uses >= tok.maxUses) {
          tok = await prisma.downloadToken.create({
            data: { token: randomToken(), fulfillmentId: f.id, expiresAt: new Date(Date.now() + 864e5), maxUses: 5 }
          });
        }
        downloadUrl = `/api/download/${tok.token}`;
      }

      return {
        title: it.titleSnapshot,
        status: f?.status ?? "PENDING",
        itemType: f?.itemType ?? null,
        unitPrice: it.unitPrice,
        value,
        downloadUrl,
        accessUrl
      };
    })
  );

  return { order, items };
}

export default async function OrderPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { paid?: string };
}) {
  const data = await buildItems(params.id);
  if (!data) notFound();
  const { order, items } = data;

  const processing = order.status === "PAID" || order.status === "PENDING";
  const delivered = items.filter((i) => i.status === "DELIVERED").length;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      {/* Auto-refresh while fulfillment is still running (webhook is async) */}
      {processing && <OrderAutoRefresh />}

      <div className="card p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-mint/20 text-2xl">
            {order.status === "FULFILLED" ? "⚡" : processing ? "⏳" : "⚠️"}
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold">Order {order.number}</h1>
            <p className="text-sm text-muted">
              {order.status === "FULFILLED"
                ? "All items delivered."
                : processing
                ? "Payment received — preparing your items. This page refreshes automatically."
                : order.status === "PARTIAL"
                ? "Some items delivered. We're retrying the rest."
                : order.status === "PENDING"
                ? "Awaiting payment confirmation."
                : "There was an issue delivering some items — our team has been alerted."}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border border-line p-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">{it.title}</p>
                <span className="text-sm text-muted">{formatMoney(it.unitPrice)}</span>
              </div>
              <div className="mt-3">
                {it.status === "DELIVERED" ? (
                  <RevealItem
                    itemType={String(it.itemType)}
                    value={it.value}
                    downloadUrl={it.downloadUrl}
                    accessUrl={it.accessUrl}
                  />
                ) : it.status === "FAILED" ? (
                  <p className="text-sm text-red-400">Delivery failed — being re-issued. Check back shortly or contact support.</p>
                ) : (
                  <p className="text-sm text-muted">Preparing…</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted">
          {delivered} of {items.length} items ready. A copy has been emailed to <b>{order.email}</b>. You can re-access
          everything anytime from <a href="/account/orders" className="text-bolt hover:underline">your orders</a>.
        </p>
      </div>
    </div>
  );
}
