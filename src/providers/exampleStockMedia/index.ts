// ─────────────────────────────────────────────────────────────
//  EXAMPLE ADAPTER #2 — a stock-media / file-download supplier.
//  Shows the DOWNLOAD delivery type: the supplier returns a real
//  file URL which we keep server-side and serve via signed links.
// ─────────────────────────────────────────────────────────────

import {
  ProviderConnector,
  NormalizedProduct,
  FulfillRequest,
  FulfillmentResult,
  requireEnv
} from "../types";

function cfg() {
  return {
    baseUrl: requireEnv("EXAMPLE_STOCKMEDIA_BASE_URL"),
    apiKey: requireEnv("EXAMPLE_STOCKMEDIA_API_KEY")
  };
}

async function api(path: string, init?: RequestInit) {
  const { baseUrl, apiKey } = cfg();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "X-Api-Key": apiKey, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(20_000)
  });
  if (!res.ok) throw new Error(`StockMedia ${path} -> ${res.status}`);
  return res.json();
}

export const exampleStockMedia: ProviderConnector = {
  id: "exampleStockMedia",
  displayName: "Example Stock Media",

  async importProducts(): Promise<NormalizedProduct[]> {
    const data = await api("/assets?per_page=100"); // 🔌 PLUG IN endpoint
    return (data.assets ?? []).map((a: any) => ({
      providerProductId: String(a.id),
      title: a.title,
      description: a.summary ?? "",
      imageUrl: a.preview_url,
      gallery: a.previews ?? [],
      category: a.type ?? "Stock Media", // photo / video / audio / template
      variants: (a.licenses ?? [{ id: "standard", name: "Standard License", price: a.price }]).map(
        (l: any) => ({
          providerVariantId: String(l.id),
          name: l.name,
          costCents: Math.round(Number(l.price) * 100),
          currency: "usd",
          available: true,
          stock: null // digital media: unlimited
        })
      )
    }));
  },

  async fulfill(req: FulfillRequest): Promise<FulfillmentResult> {
    // For download goods the supplier typically returns a signed source URL.
    const data = await api("/downloads", {
      method: "POST",
      headers: { "Idempotency-Key": req.idempotencyKey },
      body: JSON.stringify({ asset_id: req.providerProductId, license_id: req.providerVariantId })
    });
    return {
      providerOrderRef: String(data.download_id ?? ""),
      type: "DOWNLOAD",
      downloadUrl: data.file_url // kept server-side; we mint signed links from it
    };
  }
};
