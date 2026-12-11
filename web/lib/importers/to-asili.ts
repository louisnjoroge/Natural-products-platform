// The one mapping from a product read on a maker's website to what Asili saves (database) and
// shows (when no database is connected). Used by lib/website-sync.ts.
import type { SyncItem } from "../db";
import { normalizePricing } from "../pricing";
import type { Product } from "../types";
import type { ImportReviewItem } from "./core";

/** The one mapping from a product read on a maker's website to what Asili saves and shows. */
export function fromWebsite(p: ImportReviewItem): SyncItem {
  const pricing = normalizePricing(p);
  return {
    externalId: p.externalId, name: p.name, category: p.category, description: p.description,
    ingredients: p.ingredients, priceKes: pricing.priceKes, priceMaxKes: pricing.priceMaxKes, sizes: pricing.sizes ?? [],
    sizePrices: pricing.sizePrices, inStock: p.inStock, imageUrl: p.imageUrl, url: p.url, concerns: p.concerns,
  };
}

/** The same, as a buyer-facing product (used when no database is connected). */
export function websiteProduct(makerSlug: string, item: SyncItem, now = new Date().toISOString()): Product {
  return {
    id: `${makerSlug}-${item.externalId}`, makerSlug, category: item.category, name: item.name,
    description: item.description ?? "", howToUse: "", ingredients: item.ingredients ?? "", freeFrom: [],
    priceKes: item.priceKes, priceMaxKes: item.priceMaxKes, sizes: item.sizes, sizePrices: item.sizePrices,
    imageUrl: item.imageUrl, sourceUrl: item.url,
    availability: item.inStock ? "available" : "out", availabilityConfirmedAt: now, concerns: item.concerns,
    concernsFromMaker: false, // Asili's guess from the description, not the maker's choice
  };
}
