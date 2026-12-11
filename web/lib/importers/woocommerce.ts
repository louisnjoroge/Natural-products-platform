// WooCommerce shops publish their catalogue at /wp-json/wc/store/v1/products (public, read-only).
// Products that come in several sizes are "variable": each size is a "variation" with its own price,
// listed at /wp-json/wc/store/v1/products?type=variation.
import { extractIngredients, shorten, stripHtml, tidyName, type ImportedProduct } from "./core";
import type { SizePrice } from "../types";
import { clip } from "../text";

interface WooPrice { price?: string; regular_price?: string; currency_minor_unit?: number; price_range?: { min_amount?: string; max_amount?: string } | null }
interface WooProduct {
  id: number | string;
  name: string;
  permalink?: string;
  prices?: WooPrice;
  is_in_stock?: boolean;
  categories?: { name: string }[];
  short_description?: string;
  description?: string;
  images?: { src?: string }[];
  attributes?: { name?: string; terms?: { name: string }[] }[];
  variations?: { id: number | string; attributes?: { name?: string; value?: string }[] }[];
  type?: string;
}
interface WooVariation {
  id: number | string;
  parent?: number | string;
  type?: string;
  prices?: WooPrice;
  is_in_stock?: boolean;
  /** e.g. "size: 30ml" or "size: 30ml, scent: lavender" */
  variation?: string;
}

const money = (v: string | undefined, minor: number) => (v ? Number(v) / 10 ** minor : NaN);

/** "size: 30ml, scent: lavender" → "30ml / lavender" */
function variationLabel(v: string): string {
  return v
    .split(",")
    .map((part) => (part.includes(":") ? part.slice(part.indexOf(":") + 1) : part).trim())
    .filter(Boolean)
    .join(" / ");
}

/** Each size's own price, grouped by the product it belongs to. */
export function mapWooVariations(data: unknown): Map<string, (SizePrice & { id: string })[]> {
  const byParent = new Map<string, (SizePrice & { id: string })[]>();
  if (!Array.isArray(data)) return byParent;
  for (const v of data as WooVariation[]) {
    if (!v || v.parent == null || !v.variation) continue;
    const minor = v.prices?.currency_minor_unit ?? 2;
    const price = money(v.prices?.price, minor);
    const label = variationLabel(v.variation);
    if (!label || !Number.isFinite(price)) continue;
    const list = byParent.get(String(v.parent)) ?? [];
    list.push({ id: String(v.id), label: clip(label, 40), priceKes: Math.round(price), inStock: v.is_in_stock !== false });
    byParent.set(String(v.parent), list);
  }
  return byParent;
}

export function mapWooProducts(data: unknown, variations: Map<string, (SizePrice & { id: string })[]> = new Map()): ImportedProduct[] {
  if (!Array.isArray(data)) return [];
  return (data as WooProduct[])
    .filter((p) => p && typeof p.name === "string")
    .map((p) => {
      const minor = p.prices?.currency_minor_unit ?? 2;
      let min = money(p.prices?.price_range?.min_amount ?? p.prices?.price, minor);
      let max = money(p.prices?.price_range?.max_amount, minor);
      const full = stripHtml(`${p.short_description ?? ""}\n${p.description ?? ""}`);
      // Size options only for products that really come in several sizes (a "variable" product
      // or a price range). On single-size products the size list is often shop-wide and misleading.
      const hasOptions = p.type ? p.type === "variable" : Number.isFinite(max) && max > min;
      let sizes = hasOptions
        ? (p.attributes ?? [])
            .filter((a) => /size|weight|volume|ml|capacity/i.test(a.name ?? ""))
            .flatMap((a) => (a.terms ?? []).map((t) => stripHtml(t?.name)).filter(Boolean))
        : [];

      // Each size's own price, in the order the shop lists its sizes.
      let sizePrices: SizePrice[] | undefined;
      const found = hasOptions ? variations.get(String(p.id)) : undefined;
      if (found?.length) {
        const order = (p.variations ?? []).map((v) => String(v.id));
        const rank = (id: string) => (order.indexOf(id) === -1 ? order.length : order.indexOf(id));
        sizePrices = [...found].sort((a, b) => rank(a.id) - rank(b.id) || a.priceKes - b.priceKes)
          .map(({ label, priceKes, inStock }) => ({ label, priceKes, inStock }));
        sizes = sizePrices.map((s) => s.label);
        const prices = sizePrices.map((s) => s.priceKes);
        min = Math.min(...prices);
        max = Math.max(...prices);
      }

      return {
        externalId: String(p.id),
        name: tidyName(stripHtml(p.name)),
        priceKes: Number.isFinite(min) ? Math.round(min) : 0,
        priceMaxKes: Number.isFinite(max) && max > min ? Math.round(max) : undefined,
        sizes,
        sizePrices,
        inStock: p.is_in_stock !== false,
        siteCategories: (Array.isArray(p.categories) ? p.categories : []).map((c) => stripHtml(c?.name)).filter(Boolean),
        description: shorten(full),
        ingredients: extractIngredients(full),
        url: p.permalink,
        imageUrl: p.images?.[0]?.src,
      };
    });
}
