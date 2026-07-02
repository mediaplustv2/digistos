// ─────────────────────────────────────────────────────────────
//  PROVIDER REGISTRY
//  Register every supplier adapter here. To add a new provider,
//  import it and add it to the array. That's the only wiring needed.
// ─────────────────────────────────────────────────────────────

import { ProviderConnector } from "./types";
import { exampleKeyProvider } from "./exampleKeyProvider";
import { exampleStockMedia } from "./exampleStockMedia";

const connectors: ProviderConnector[] = [
  exampleKeyProvider,
  exampleStockMedia
  // 👉 add your real adapters here, e.g. kinguinProvider, shutterstockProvider...
];

const byId = new Map(connectors.map((c) => [c.id, c]));

export function getProvider(id: string): ProviderConnector {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown provider "${id}". Did you register it in registry.ts?`);
  return c;
}

export function listProviders(): ProviderConnector[] {
  return connectors;
}
