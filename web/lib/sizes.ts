// A maker typing their own sizes and prices ("15ml KES 1,000", "30ml KES 1,800").
import { parseKes } from "./price";
import type { SizePrice } from "./types";

/** inStock: kept from before when editing, so a sold-out size stays sold out. */
export interface SizeRow { label: string; price: string; inStock?: boolean }

export type SizeResult =
  | { ok: true; sizePrices: SizePrice[]; sizes: string[]; priceKes: number; priceMaxKes?: number }
  | { ok: false; error: string };

export const MAX_SIZES = 10;

/** Checks the rows and turns them into size prices; empty rows are ignored. */
export function buildSizePrices(rows: SizeRow[]): SizeResult {
  const filled = rows.filter((r) => r.label.trim() || r.price.trim());
  if (filled.length < 2) return { ok: false, error: "Add at least two sizes with their prices, or switch sizes off." };
  if (filled.length > MAX_SIZES) return { ok: false, error: `Up to ${MAX_SIZES} sizes.` };
  const seen = new Set<string>();
  const sizePrices: SizePrice[] = [];
  for (const r of filled) {
    const label = Array.from(r.label.trim()).slice(0, 40).join("");
    if (!label) return { ok: false, error: "Give every size a name, e.g. 15ml or 250g." };
    const p = parseKes(r.price, `the price for ${label}`);
    if (!p.ok) return { ok: false, error: p.error };
    const price = p.kes;
    if (seen.has(label.toLowerCase())) return { ok: false, error: `${label} is listed twice.` };
    seen.add(label.toLowerCase());
    sizePrices.push({ label, priceKes: price, inStock: r.inStock ?? true });
  }
  const prices = sizePrices.map((s) => s.priceKes);
  const min = Math.min(...prices), max = Math.max(...prices);
  return { ok: true, sizePrices, sizes: sizePrices.map((s) => s.label), priceKes: min, priceMaxKes: max > min ? max : undefined };
}
