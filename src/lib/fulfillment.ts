// ─────────────────────────────────────────────────────────────
//  FULFILLMENT ENGINE
//  Runs after an order is PAID. For each order line it calls the
//  right provider adapter, encrypts the issued item, mints signed
//  download links for files, updates order status, and emails the
//  customer. Retries transient failures; flags hard failures for
//  the admin (manual re-issue available from the dashboard).
// ─────────────────────────────────────────────────────────────

import { prisma } from "./db";
import { getProvider } from "@/providers/registry";
import { encrypt, randomToken } from "./crypto";
import { logEvent } from "./logger";
import { sendMail, deliveryEmailHtml } from "./mailer";
import type { FulfillmentResult } from "@/providers/types";

const MAX_ATTEMPTS = 3;
const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function backoff(attempt: number) {
  return new Promise((r) => setTimeout(r, Math.min(1000 * 2 ** attempt, 8000)));
}

// Store the issued item. Secrets are encrypted; download sources become signed tokens.
async function persistResult(fulfillmentId: string, result: FulfillmentResult) {
  const secretPayload = JSON.stringify({
    licenseKey: result.licenseKey,
    accessUrl: result.accessUrl,
    meta: result.meta ?? {}
  });

  await prisma.fulfillment.update({
    where: { id: fulfillmentId },
    data: {
      status: "DELIVERED",
      itemType: result.type,
      providerOrderRef: result.providerOrderRef,
      encryptedPayload: encrypt(secretPayload),
      sourceUrl: result.downloadUrl ?? null, // raw file url, never exposed to client
      fulfilledAt: new Date(),
      lastError: null
    }
  });

  // For DOWNLOAD items, pre-mint a single-use, time-limited token.
  if (result.type === "DOWNLOAD" && result.downloadUrl) {
    await prisma.downloadToken.create({
      data: {
        token: randomToken(),
        fulfillmentId,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24h
        maxUses: 5
      }
    });
  }
}

// Fulfill a single order line, with retries.
async function fulfillItem(orderNumber: string, customerEmail: string, fulfillmentId: string) {
  const f = await prisma.fulfillment.findUnique({
    where: { id: fulfillmentId },
    include: { orderItem: { include: { variant: { include: { product: true } } } } }
  });
  if (!f) return;
  if (f.status === "DELIVERED") return; // idempotent

  const variant = f.orderItem.variant;
  const product = variant.product;
  const provider = getProvider(f.providerId);

  for (let attempt = f.attempts; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      await prisma.fulfillment.update({
        where: { id: fulfillmentId },
        data: { status: "PROCESSING", attempts: attempt + 1 }
      });

      const result = await provider.fulfill({
        providerProductId: product.providerProductId,
        providerVariantId: variant.providerVariantId,
        quantity: f.orderItem.quantity,
        // Stable idempotency key so retries never double-issue at the supplier.
        idempotencyKey: `${orderNumber}:${f.orderItemId}`,
        customerEmail,
        orderNumber
      });

      await persistResult(fulfillmentId, result);
      await logEvent("fulfillment", "info", `Delivered item for ${orderNumber}`, { fulfillmentId });
      return;
    } catch (err: any) {
      const msg = err?.message ?? String(err);
      await prisma.fulfillment.update({
        where: { id: fulfillmentId },
        data: { status: "FAILED", lastError: msg }
      });
      await logEvent("fulfillment", "warn", `Attempt ${attempt + 1} failed for ${orderNumber}: ${msg}`, {
        fulfillmentId
      });
      if (attempt + 1 < MAX_ATTEMPTS) await backoff(attempt);
    }
  }

  // Exhausted retries — alert the admin.
  await logEvent("fulfillment", "error", `FULFILLMENT FAILED for ${orderNumber}`, { fulfillmentId });
  await alertAdmin(orderNumber, fulfillmentId);
}

async function alertAdmin(orderNumber: string, fulfillmentId: string) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  await sendMail(
    adminEmail,
    `⚠️ Fulfillment failed — ${orderNumber}`,
    `<p>An item in order <b>${orderNumber}</b> could not be delivered after ${MAX_ATTEMPTS} attempts.</p>
     <p>Open the admin dashboard to re-issue it: <a href="${SITE()}/admin/orders">Admin → Orders</a></p>
     <p>Fulfillment id: ${fulfillmentId}</p>`
  );
}

// Public entry point: fulfill an entire paid order.
export async function fulfillOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { fulfillment: true } } }
  });
  if (!order) throw new Error("Order not found");
  if (order.status !== "PAID" && order.status !== "PARTIAL" && order.status !== "FAILED") return;

  // Ensure a Fulfillment row exists per item.
  for (const item of order.items) {
    if (!item.fulfillment) {
      const variant = await prisma.variant.findUnique({
        where: { id: item.variantId },
        include: { product: true }
      });
      await prisma.fulfillment.create({
        data: {
          orderId: order.id,
          orderItemId: item.id,
          providerId: variant!.product.providerId
        }
      });
    }
  }

  const fresh = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { fulfillment: true } } }
  });

  // Fulfill each line (sequential keeps supplier rate limits happy; parallelize if safe).
  for (const item of fresh!.items) {
    if (item.fulfillment) await fulfillItem(order.number, order.email, item.fulfillment.id);
  }

  // Recompute order status.
  const final = await prisma.fulfillment.findMany({ where: { orderId } });
  const delivered = final.filter((x) => x.status === "DELIVERED").length;
  const status =
    delivered === final.length ? "FULFILLED" : delivered === 0 ? "FAILED" : "PARTIAL";
  await prisma.order.update({ where: { id: orderId }, data: { status } });

  // Email the customer what we managed to deliver.
  if (delivered > 0) await sendDeliveryEmail(orderId);
  return status;
}

async function sendDeliveryEmail(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { fulfillment: true } } }
  });
  if (!order) return;

  // We email keys only if you choose to; safest is to link to the account page.
  const items = order.items
    .filter((i) => i.fulfillment?.status === "DELIVERED")
    .map((i) => ({
      title: i.titleSnapshot,
      type: String(i.fulfillment?.itemType ?? "DIGITAL"),
      // Prefer a link over emailing the raw key (more secure / one-time reveal).
      link: `${SITE()}/order/${order.id}`
    }));

  await sendMail(
    order.email,
    `Your order ${order.number} is ready ⚡`,
    deliveryEmailHtml(order.number, `${SITE()}/order/${order.id}`, items)
  );
}

// Re-issue a single failed fulfillment from the admin dashboard.
export async function reissue(fulfillmentId: string) {
  const f = await prisma.fulfillment.findUnique({
    where: { id: fulfillmentId },
    include: { order: true }
  });
  if (!f) throw new Error("Fulfillment not found");
  await prisma.fulfillment.update({
    where: { id: fulfillmentId },
    data: { status: "PENDING", attempts: 0, lastError: null }
  });
  await fulfillItem(f.order.number, f.order.email, fulfillmentId);
  // refresh order status
  const all = await prisma.fulfillment.findMany({ where: { orderId: f.orderId } });
  const delivered = all.filter((x) => x.status === "DELIVERED").length;
  const status = delivered === all.length ? "FULFILLED" : delivered === 0 ? "FAILED" : "PARTIAL";
  await prisma.order.update({ where: { id: f.orderId }, data: { status } });
}
