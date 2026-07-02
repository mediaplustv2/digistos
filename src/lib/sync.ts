// ─────────────────────────────────────────────────────────────
//  CATALOG SYNC
//  Pulls products from each registered provider, applies your
//  markup rules, and upserts them. Run on a schedule (cron) and
//  on-demand from the admin dashboard.
// ─────────────────────────────────────────────────────────────

import { prisma } from "./db";
import { listProviders, getProvider } from "@/providers/registry";
import { computeSellPrice } from "./pricing";
import { logEvent } from "./logger";

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

async function ensureCategory(name?: string) {
  if (!name) return null;
  const slug = slugify(name);
  return prisma.category.upsert({
    where: { slug },
    update: {},
    create: { name, slug }
  });
}

export async function syncProvider(providerId: string) {
  const provider = getProvider(providerId);
  await logEvent("sync", "info", `Sync started: ${provider.displayName}`);
  let imported = 0;

  const products = await provider.importProducts();

  for (const p of products) {
    const category = await ensureCategory(p.category);
    const baseCost = Math.min(...p.variants.map((v) => v.costCents));

    const sellPrice = await computeSellPrice({
      providerId,
      categoryId: category?.id,
      costCents: baseCost
    });

    // Upsert the product by its stable (provider, providerProductId) pair.
    const product = await prisma.product.upsert({
      where: { providerId_providerProductId: { providerId, providerProductId: p.providerProductId } },
      update: {
        title: p.title,
        description: p.description,
        imageUrl: p.imageUrl,
        galleryJson: p.gallery ?? [],
        categoryId: category?.id,
        costPrice: baseCost,
        sellPrice,
        lastSyncedAt: new Date()
      },
      create: {
        slug: `${slugify(p.title)}-${p.providerProductId}`.slice(0, 90),
        title: p.title,
        description: p.description,
        imageUrl: p.imageUrl,
        galleryJson: p.gallery ?? [],
        categoryId: category?.id,
        providerId,
        providerProductId: p.providerProductId,
        costPrice: baseCost,
        sellPrice,
        lastSyncedAt: new Date()
      }
    });

    // Upsert variants.
    for (const v of p.variants) {
      const vSell = await computeSellPrice({
        providerId,
        categoryId: category?.id,
        costCents: v.costCents
      });
      await prisma.variant.upsert({
        where: {
          productId_providerVariantId: { productId: product.id, providerVariantId: v.providerVariantId }
        },
        update: { name: v.name, costPrice: v.costCents, sellPrice: vSell, available: v.available, stock: v.stock ?? null },
        create: {
          productId: product.id,
          providerVariantId: v.providerVariantId,
          name: v.name,
          costPrice: v.costCents,
          sellPrice: vSell,
          available: v.available,
          stock: v.stock ?? null
        }
      });
    }
    imported++;
  }

  await logEvent("sync", "info", `Sync finished: ${provider.displayName} (${imported} products)`);
  return imported;
}

export async function syncAll() {
  let total = 0;
  for (const p of listProviders()) {
    try {
      total += await syncProvider(p.id);
    } catch (err: any) {
      await logEvent("sync", "error", `Sync failed for ${p.id}: ${err?.message ?? err}`);
    }
  }
  return total;
}
