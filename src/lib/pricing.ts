import { prisma } from "./db";
import type { MarkupType } from "@prisma/client";

// Apply a markup rule to a supplier cost price (cents) -> sell price (cents).
export function applyMarkup(
  costCents: number,
  markupType: MarkupType,
  markupValue: number,
  roundTo = 0
): number {
  let sell =
    markupType === "PERCENT"
      ? Math.round(costCents * (1 + markupValue / 100))
      : costCents + markupValue;

  if (roundTo && roundTo > 0) {
    // Round UP to the nearest "roundTo" then subtract 1 cent to land on .x9
    // e.g. roundTo=100 turns 1240 -> 1299 ("$12.99")
    sell = Math.ceil(sell / roundTo) * roundTo - 1;
  }
  return Math.max(sell, 1);
}

// Resolve the best pricing rule for a given provider/category.
// Per-product overrides (on the Product row) take precedence and are handled by the caller.
export async function resolveRule(providerId: string, categoryId?: string | null) {
  const rules = await prisma.pricingRule.findMany({ orderBy: { priority: "desc" } });

  // Most specific match wins: provider+category > provider > category > global.
  const score = (r: { providerId: string | null; categoryId: string | null }) =>
    (r.providerId === providerId ? 2 : r.providerId === null ? 0 : -100) +
    (categoryId && r.categoryId === categoryId ? 1 : r.categoryId === null ? 0 : -100);

  const eligible = rules
    .map((r) => ({ r, s: score(r) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s || b.r.priority - a.r.priority);

  return eligible[0]?.r ?? null;
}

// Compute the customer sell price for a product/variant during import/sync.
export async function computeSellPrice(opts: {
  providerId: string;
  categoryId?: string | null;
  costCents: number;
  productMarkupType?: MarkupType | null;
  productMarkupValue?: number | null;
}): Promise<number> {
  // 1) per-product override
  if (opts.productMarkupType && opts.productMarkupValue != null) {
    return applyMarkup(opts.costCents, opts.productMarkupType, opts.productMarkupValue);
  }
  // 2) matched rule
  const rule = await resolveRule(opts.providerId, opts.categoryId);
  if (rule) return applyMarkup(opts.costCents, rule.markupType, rule.markupValue, rule.roundTo);
  // 3) fallback: 20% markup
  return applyMarkup(opts.costCents, "PERCENT", 20);
}
