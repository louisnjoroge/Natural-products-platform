// A maker typing their own sizes and prices ("15ml KES 1,000", "30ml KES 1,800").
import type { SizePrice } from "./types";

export interface SizeRow { label: string; price: string }

export type SizeResult =
  | { ok: true; sizePrices: SizePrice[]; sizes: string[]; priceKes: number; priceMaxKes?: number }
  | { ok: false; error: string };

export const MAX_SIZES = 10;
const toKes = (s: string) => Number(s.replace(/[^\d.]/g, ""));

/** Checks the rows and turns them into size prices; empty rows are ignored. */
export function buildSizePrices(rows: SizeRow[]): SizeResult {
  const filled = rows.filter((r) => r.label.trim() || r.price.trim());
  if (filled.length < 2) return { ok: false, error: "Add at least two sizes with their prices, or switch sizes off." };
  if (filled.length > MAX_SIZES) return { ok: false, error: `Up to ${MAX_SIZES} sizes.` };
  const seen = new Set<string>();
  const sizePrices: SizePrice[] = [];
  for (const r of filled) {
    const label = r.label.trim().slice(0, 40);
    const price = toKes(r.price);
    if (!label) return { ok: false, error: "Give every size a name, e.g. 15ml or 250g." };
    if (!price || price <= 0) return { ok: false, error: `Add a price in KES for ${label}.` };
    if (seen.has(label.toLowerCase())) return { ok: false, error: `${label} is listed twice.` };
    seen.add(label.toLowerCase());
    sizePrices.push({ label, priceKes: Math.round(price), inStock: true });
  }
  const prices = sizePrices.map((s) => s.priceKes);
  const min = Math.min(...prices), max = Math.max(...prices);
  return { ok: true, sizePrices, sizes: sizePrices.map((s) => s.label), priceKes: min, priceMaxKes: max > min ? max : undefined };
}
