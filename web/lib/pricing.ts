// The ONE place for the rules about a product's price and sizes. Everything else (website
// importers, the maker's form, the database read and write, the product page, the basket, the
// download) uses these functions, so the rules can't drift apart.
//
// The rules:
//  - A price is a whole number of KES from 0 to MAX_PRICE_KES.
//  - A size has a name (1–40 characters, never cut through an emoji), a price, and in stock or not.
//  - Up to 30 sizes are kept; the same size name twice keeps the first one.
//  - When sizes have their own prices, the product's price is the cheapest size and its top price
//    the dearest ("from KES X"), and its size list is the size names, in the same order.
//  - A product with a single named size keeps that size and its price (wherever it came from).
//  - The chosen size sets the exact price in the basket and the WhatsApp order.
import { kes, priceLabel } from "./format";
import { MAX_PRICE_KES } from "./price";
import { clip, cleanText } from "./text";
import type { SizePrice } from "./types";

export const MAX_STORED_SIZES = 30;
export const MAX_SIZE_LABEL = 40;

/** A product's price and sizes, as every part of the app holds them. */
export interface Pricing {
  priceKes: number;
  /** Set only when sizes cost different amounts ("from KES X"). */
  priceMaxKes?: number;
  /** Size names; for products whose website lists sizes without their own prices. */
  sizes?: string[];
  /** Each size's own price. When present, it decides priceKes, priceMaxKes and sizes. */
  sizePrices?: SizePrice[];
}

/** A usable price: a number of KES from 0 to MAX_PRICE_KES. */
export const okPrice = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_PRICE_KES;
const sizeLabel = (s: unknown) => clip(cleanText(s).trim(), MAX_SIZE_LABEL);

/** Cleans a list of sizes with prices from anywhere (a website, the phone, the database). */
export function cleanSizePrices(list: unknown): SizePrice[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: SizePrice[] = [];
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const label = sizeLabel(o.label);
    const price = typeof o.priceKes === "string" ? Number(o.priceKes) : o.priceKes;
    if (!label || !okPrice(price) || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    out.push({ label, priceKes: Math.round(price), inStock: o.inStock !== false });
    if (out.length === MAX_STORED_SIZES) break;
  }
  return out;
}

/** The whole pricing, made consistent: size prices (if any) decide the price, top price and size names. */
export function normalizePricing(p: Pricing): Pricing {
  const sizePrices = cleanSizePrices(p.sizePrices);
  if (sizePrices.length) {
    const prices = sizePrices.map((s) => s.priceKes);
    const min = Math.min(...prices), max = Math.max(...prices);
    return { priceKes: min, priceMaxKes: max > min ? max : undefined, sizes: sizePrices.map((s) => s.label), sizePrices };
  }
  const priceKes = okPrice(p.priceKes) ? Math.round(p.priceKes) : 0;
  const top = okPrice(p.priceMaxKes) ? Math.round(p.priceMaxKes) : undefined;
  const sizes = (Array.isArray(p.sizes) ? p.sizes : []).map(sizeLabel).filter(Boolean).slice(0, MAX_STORED_SIZES);
  return { priceKes, priceMaxKes: top !== undefined && top > priceKes ? top : undefined, sizes: sizes.length ? sizes : undefined };
}

/**
 * The maker typed one price on the Edit form. A single named size keeps its name and stock;
 * sizes from a website without their own prices stay listed; otherwise it's just one price.
 */
export function withSinglePrice(before: Pricing | undefined, kes: number): Pricing {
  const one = before?.sizePrices?.length === 1 ? before.sizePrices[0] : undefined;
  if (one) return normalizePricing({ priceKes: kes, sizePrices: [{ ...one, priceKes: kes }] });
  if (before && !before.sizePrices?.length && before.sizes?.length) {
    return normalizePricing({ priceKes: kes, priceMaxKes: before.priceMaxKes, sizes: before.sizes });
  }
  return { priceKes: Math.round(kes) };
}

// --- Database (column names in snake_case) ----------------------------------------------------

export interface SizePriceRow { label: string; price_kes: number | string; in_stock?: boolean }

export function sizePricesToRows(list?: SizePrice[]): SizePriceRow[] {
  return cleanSizePrices(list).map((s) => ({ label: s.label, price_kes: s.priceKes, in_stock: s.inStock !== false }));
}
export function sizePricesFromRows(rows: unknown): SizePrice[] | undefined {
  const list = cleanSizePrices(Array.isArray(rows)
    ? rows.map((r) => ({ label: (r as SizePriceRow)?.label, priceKes: Number((r as SizePriceRow)?.price_kes), inStock: (r as SizePriceRow)?.in_stock }))
    : []);
  return list.length ? list : undefined;
}
/** The four price columns of the products table, ready to save. */
export function pricingToColumns(p: Pricing) {
  const n = normalizePricing(p);
  return { price_kes: n.priceKes, price_max_kes: n.priceMaxKes ?? null, sizes: n.sizes ?? [], size_prices: sizePricesToRows(n.sizePrices) };
}
/** Read the price columns back. */
export function pricingFromColumns(r: { price_kes: number | string; price_max_kes?: number | string | null; sizes?: string[] | null; size_prices?: unknown }): Pricing {
  return normalizePricing({
    priceKes: Number(r.price_kes),
    priceMaxKes: r.price_max_kes == null ? undefined : Number(r.price_max_kes),
    sizes: r.sizes ?? undefined,
    sizePrices: sizePricesFromRows(r.size_prices),
  });
}

// --- Showing it -------------------------------------------------------------------------------

/** "KES 1,500", or "from KES 1,000" when sizes cost different amounts. */
export const priceText: (p: Pick<Pricing, "priceKes" | "priceMaxKes">) => string = priceLabel;

/** "15ml KES 1,000 · 30ml KES 1,800 (sold out)", or "15ml, 30ml" when sizes have no own price; "" if none. */
export function sizesText(p: Pricing): string {
  if (p.sizePrices?.length) return p.sizePrices.map((s) => `${s.label} ${kes(s.priceKes)}${s.inStock === false ? " (sold out)" : ""}`).join(" · ");
  return (p.sizes ?? []).join(", ");
}

/** What a buyer can choose on the product page. */
export interface SizeChoice { label: string; priceKes?: number; inStock: boolean }
export function sizeChoices(p: Pricing): SizeChoice[] {
  if (p.sizePrices?.length) return p.sizePrices.map((s) => ({ label: s.label, priceKes: s.priceKes, inStock: s.inStock !== false }));
  return (p.sizes ?? []).map((label) => ({ label, inStock: true }));
}
/** The size picked first: the first one in stock. */
export const firstChoice = (p: Pricing) => { const c = sizeChoices(p); return (c.find((x) => x.inStock) ?? c[0])?.label; };

/** Price for the chosen size: exact when the size has its own price, otherwise the product's "from" price. */
export function priceForSize(p: Pricing, label: string | undefined): Pick<Pricing, "priceKes" | "priceMaxKes"> {
  const s = label ? p.sizePrices?.find((x) => x.label === label) : undefined;
  return s ? { priceKes: s.priceKes, priceMaxKes: undefined } : { priceKes: p.priceKes, priceMaxKes: p.priceMaxKes };
}
