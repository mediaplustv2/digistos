// ─────────────────────────────────────────────────────────────
//  PROVIDER CONNECTOR CONTRACT
//
//  Every third-party platform you connect = ONE adapter that
//  implements this interface. To add a new supplier you:
//    1. Create src/providers/<yourProvider>/index.ts
//    2. Implement importProducts() + fulfill()
//    3. Register it in src/providers/registry.ts
//    4. Add its credentials to .env
//
//  Nothing else in the app needs to change. The catalog sync and
//  the fulfillment engine talk to suppliers ONLY through this shape.
// ─────────────────────────────────────────────────────────────

import type { DeliveryType } from "@prisma/client";

// A normalized product as the rest of the app understands it.
// Your adapter maps the supplier's raw response into this shape.
export interface NormalizedVariant {
  providerVariantId: string;
  name: string;            // "Standard", "1-year", "4K", etc.
  costCents: number;       // supplier price in minor units
  currency: string;        // "usd"
  available: boolean;
  stock?: number | null;   // null = on-demand / unlimited
}

export interface NormalizedProduct {
  providerProductId: string;
  title: string;
  description: string;
  imageUrl?: string;
  gallery?: string[];
  category?: string;       // free-text; sync maps it to a Category
  variants: NormalizedVariant[];
}

// What an adapter returns after issuing a digital item for one order line.
export interface FulfillmentResult {
  providerOrderRef?: string;     // supplier transaction id (for support/refunds)
  type: DeliveryType;            // how to present it to the customer
  // ONE of the following, depending on type:
  licenseKey?: string;           // LICENSE_KEY / ACCESS_TOKEN
  accessUrl?: string;            // ACCESS_URL
  downloadUrl?: string;          // DOWNLOAD — the real source file (kept server-side)
  // Free-form extra detail to store encrypted (e.g. login + password).
  meta?: Record<string, unknown>;
}

// Input the engine hands to fulfill() for a single purchased line.
export interface FulfillRequest {
  providerProductId: string;
  providerVariantId: string;
  quantity: number;
  // Idempotency: pass the same key on retries so suppliers don't double-issue.
  idempotencyKey: string;
  customerEmail: string;
  orderNumber: string;
}

export interface ProviderConnector {
  /** Stable id, also used as the key in the registry and env var prefix. */
  readonly id: string;
  readonly displayName: string;

  /** Pull the full (or paged) catalog from the supplier, normalized. */
  importProducts(): Promise<NormalizedProduct[]>;

  /** Issue/fetch the digital item for one paid order line. */
  fulfill(req: FulfillRequest): Promise<FulfillmentResult>;

  /** Optional: verify an incoming webhook signature. */
  verifyWebhook?(rawBody: string, headers: Record<string, string>): boolean;

  /** Optional: react to a verified webhook (price change, restock, etc.). */
  handleWebhook?(event: unknown): Promise<void>;
}

// Small helper for adapters: read a required env var with a clear error.
export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} — set it in .env`);
  return v;
}
