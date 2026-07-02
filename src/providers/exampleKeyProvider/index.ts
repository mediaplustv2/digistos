// ─────────────────────────────────────────────────────────────
//  EXAMPLE ADAPTER #1 — a license-key / game-key supplier.
//
//  This is a TEMPLATE. Replace the endpoints, request/response
//  shapes, and auth header to match YOUR real supplier's API docs.
//  Every "// 🔌 PLUG IN" comment marks something you customize.
// ─────────────────────────────────────────────────────────────

import {
  ProviderConnector,
  NormalizedProduct,
  FulfillRequest,
  FulfillmentResult,
  requireEnv
} from "../types";
import { verifyHmac } from "@/lib/crypto";

function cfg() {
  return {
    baseUrl: requireEnv("EXAMPLE_KEYPROVIDER_BASE_URL"),
    apiKey: requireEnv("EXAMPLE_KEYPROVIDER_API_KEY"),
    webhookSecret: process.env.EXAMPLE_KEYPROVIDER_WEBHOOK_SECRET ?? ""
  };
}

async function api(path: string, init?: RequestInit) {
  const { baseUrl, apiKey } = cfg();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      // 🔌 PLUG IN: match your supplier's auth scheme (Bearer, X-Api-Key, Basic...)
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    // Suppliers can be slow; fail fast and let the engine retry.
    signal: AbortSignal.timeout(20_000)
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`KeyProvider ${path} -> ${res.status} ${body.slice(0, 300)}`);
  }
  return res.json();
}

export const exampleKeyProvider: ProviderConnector = {
  id: "exampleKeyProvider",
  displayName: "Example Key Supplier",

  async importProducts(): Promise<NormalizedProduct[]> {
    // 🔌 PLUG IN: real catalog endpoint + pagination.
    const data = await api("/products?limit=100");

    // 🔌 PLUG IN: map the supplier's response to NormalizedProduct[].
    // The shape below is illustrative — adjust field names to the real API.
    return (data.items ?? []).map((p: any) => ({
      providerProductId: String(p.id),
      title: p.name,
      description: p.description ?? "",
      imageUrl: p.image,
      gallery: p.screenshots ?? [],
      category: p.category ?? "Software",
      variants: (p.editions ?? [{ id: "default", name: "Standard", price: p.price }]).map((v: any) => ({
        providerVariantId: String(v.id),
        name: v.name ?? "Standard",
        costCents: Math.round(Number(v.price) * 100), // supplier gives dollars -> cents
        currency: (p.currency ?? "usd").toLowerCase(),
        available: v.in_stock ?? true,
        stock: v.stock ?? null
      }))
    }));
  },

  async fulfill(req: FulfillRequest): Promise<FulfillmentResult> {
    // 🔌 PLUG IN: real "issue key / create order" endpoint.
    // Pass an idempotency key so retries never double-charge / double-issue.
    const data = await api("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": req.idempotencyKey },
      body: JSON.stringify({
        product_id: req.providerProductId,
        edition_id: req.providerVariantId,
        quantity: req.quantity,
        buyer_email: req.customerEmail,
        reference: req.orderNumber
      })
    });

    // 🔌 PLUG IN: read the issued key / download / token from the response.
    return {
      providerOrderRef: String(data.order_id ?? ""),
      type: "LICENSE_KEY",
      licenseKey: data.license_key, // e.g. "XXXX-YYYY-ZZZZ"
      meta: { redeemUrl: data.redeem_url }
    };
  },

  verifyWebhook(rawBody, headers) {
    const sig = headers["x-signature"] || headers["x-webhook-signature"] || "";
    const { webhookSecret } = cfg();
    if (!webhookSecret || !sig) return false;
    return verifyHmac(rawBody, sig, webhookSecret);
  },

  async handleWebhook(event: any) {
    // 🔌 PLUG IN: handle "price.updated", "product.out_of_stock", etc.
    // e.g. flip Product.active off when supplier reports discontinued.
    void event;
  }
};
