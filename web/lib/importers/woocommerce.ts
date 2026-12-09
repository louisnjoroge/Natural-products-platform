// WooCommerce shops publish their catalogue at /wp-json/wc/store/v1/products (public, read-only).
import { extractIngredients, shorten, stripHtml, tidyName, type ImportedProduct } from "./core";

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
  type?: string;
}

const money = (v: string | undefined, minor: number) => (v ? Number(v) / 10 ** minor : NaN);

export function mapWooProducts(data: unknown): ImportedProduct[] {
  if (!Array.isArray(data)) return [];
  return (data as WooProduct[])
    .filter((p) => p && typeof p.name === "string")
    .map((p) => {
      const minor = p.prices?.currency_minor_unit ?? 2;
      const min = money(p.prices?.price_range?.min_amount ?? p.prices?.price, minor);
      const max = money(p.prices?.price_range?.max_amount, minor);
      const full = stripHtml(`${p.short_description ?? ""}\n${p.description ?? ""}`);
      // Size options only for products that really come in several sizes (a "variable" product
      // or a price range). On single-size products the size list is often shop-wide and misleading.
      const hasOptions = p.type ? p.type === "variable" : Number.isFinite(max) && max > min;
      const sizes = hasOptions
        ? (p.attributes ?? [])
            .filter((a) => /size|weight|volume|ml|capacity/i.test(a.name ?? ""))
            .flatMap((a) => (a.terms ?? []).map((t) => t.name))
        : [];
      return {
        externalId: String(p.id),
        name: tidyName(stripHtml(p.name)),
        priceKes: Number.isFinite(min) ? Math.round(min) : 0,
        priceMaxKes: Number.isFinite(max) && max > min ? Math.round(max) : undefined,
        sizes,
        inStock: p.is_in_stock !== false,
        siteCategories: (p.categories ?? []).map((c) => stripHtml(c.name)),
        description: shorten(full),
        ingredients: extractIngredients(full),
        url: p.permalink,
        imageUrl: p.images?.[0]?.src,
      };
    });
}
