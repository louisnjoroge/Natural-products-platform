// Server-side product catalogue: built-in sample products plus products synced from
// connected makers' websites (refreshed at most once an hour per server).
// Pages on the server get products from here; nothing in this file runs in the browser.
import { CONNECTED_MAKERS } from "./connected-makers";
import { getMakers, isShownCategory } from "./data";
import { importFromWebsite } from "./importers/fetch";
import { CIRCLES, CONCERNS, PRODUCTS } from "./sample-data";
import { circleCover, effectiveAvailability, searchProducts } from "./search";
import type { Area, Product } from "./types";
import { nairobiDayIndex, pickFeatured } from "./featured";
import { featuredConcernOrder, getWeather } from "./weather";

const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; products: Product[] }>();

async function syncMaker(slug: string, site: string): Promise<Product[]> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.products;
  try {
    const res = await importFromWebsite(site);
    if (!res.ok) return hit?.products ?? [];
    const now = new Date().toISOString();
    const products: Product[] = res.products.map((p) => ({
      id: `${slug}-${p.externalId}`,
      makerSlug: slug,
      category: p.category,
      name: p.name,
      description: p.description, // the maker's own words
      howToUse: "",
      ingredients: p.ingredients ?? "",
      freeFrom: [],
      priceKes: p.priceKes,
      priceMaxKes: p.priceMaxKes,
      sizes: p.sizes,
      imageUrl: p.imageUrl,
      sourceUrl: p.url,
      availability: p.inStock ? "available" : "out",
      availabilityConfirmedAt: now,
      concerns: p.concerns,
    }));
    cache.set(slug, { at: Date.now(), products });
    return products;
  } catch {
    return hit?.products ?? [];
  }
}

export async function getAllProducts(): Promise<Product[]> {
  const synced = await Promise.all(CONNECTED_MAKERS.filter((m) => m.syncedFrom).map((m) => syncMaker(m.slug, m.syncedFrom!)));
  return [...PRODUCTS, ...synced.flat()];
}

/** Everything listed, minus categories not shown to buyers yet. All buyer pages use this. */
async function getShownProducts(): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => isShownCategory(p.category));
}

const live = (p: Product): Product => ({ ...p, availability: effectiveAvailability(p) });

export async function getProduct(id: string) {
  const p = (await getShownProducts()).find((x) => x.id === id);
  return p && live(p);
}
export async function getMakerProducts(slug: string) {
  return (await getShownProducts()).filter((p) => p.makerSlug === slug).map(live);
}
export async function getCategoryProducts(category: string) {
  return (await getShownProducts()).filter((p) => p.category === category).map(live);
}
export async function search(q: string, area: Area) {
  return searchProducts(q, await getShownProducts(), getMakers(), CONCERNS, { lat: area.lat, lng: area.lng });
}
export async function searchInMaker(q: string, makerSlug: string, area: Area) {
  const products = (await getShownProducts()).filter((p) => p.makerSlug === makerSlug);
  return searchProducts(q, products, getMakers(), CONCERNS, { lat: area.lat, lng: area.lng, radiusKm: 100_000 });
}
export async function getCircleCover(product: Product, area: Area) {
  return circleCover(product, await getShownProducts(), getMakers(), CIRCLES, area);
}

/** Featured problem for the buyer's town: weather-led concern, one pick per maker, fair daily turns. */
export async function getFeatured(area: Area) {
  const [products, weather] = await Promise.all([getShownProducts(), getWeather(area.lat, area.lng)]);
  const now = new Date();
  return pickFeatured({
    order: featuredConcernOrder(weather, area.name, now),
    concerns: CONCERNS,
    products,
    makers: getMakers(),
    area,
    dayIndex: nairobiDayIndex(now),
  });
}
