// The one place pages get data from. Today: built-in sample data.
// Next step: read from Supabase (search_products, circle_cover, public_products)
// when NEXT_PUBLIC_SUPABASE_URL is set, keeping these same function signatures.
import { AREAS, CATEGORIES, CIRCLES, CONCERNS, MAKERS, PRODUCTS } from "./sample-data";
import { circleCover, effectiveAvailability, searchProducts } from "./search";
import type { Area, Maker, Product } from "./types";

export const DEFAULT_AREA = AREAS[0];

export function getAreas(): Area[] {
  return AREAS;
}
export function getArea(name?: string | null): Area {
  return AREAS.find((a) => a.name === name) ?? DEFAULT_AREA;
}
export function getCategories() {
  return CATEGORIES;
}
export function getConcerns() {
  return CONCERNS;
}
export function getMakers(): Maker[] {
  return MAKERS;
}
export function getMaker(slug: string): Maker | undefined {
  return MAKERS.find((m) => m.slug === slug);
}
export function getProduct(id: string): Product | undefined {
  const p = PRODUCTS.find((x) => x.id === id);
  return p && { ...p, availability: effectiveAvailability(p) };
}
export function getMakerProducts(slug: string): Product[] {
  return PRODUCTS.filter((p) => p.makerSlug === slug).map((p) => ({ ...p, availability: effectiveAvailability(p) }));
}
export function getCategoryProducts(category: string): Product[] {
  return PRODUCTS.filter((p) => p.category === category).map((p) => ({ ...p, availability: effectiveAvailability(p) }));
}
export function search(q: string, area: Area) {
  return searchProducts(q, PRODUCTS, MAKERS, CONCERNS, { lat: area.lat, lng: area.lng });
}
export function searchInMaker(q: string, makerSlug: string, area: Area) {
  const products = PRODUCTS.filter((p) => p.makerSlug === makerSlug);
  return searchProducts(q, products, MAKERS, CONCERNS, { lat: area.lat, lng: area.lng, radiusKm: 1000 });
}
export function getCircleCover(product: Product, area: Area) {
  return circleCover(product, PRODUCTS, MAKERS, CIRCLES, area);
}
export function getCirclePartners(makerSlug: string): Maker[] {
  const slugs = new Set(CIRCLES.filter((c) => c.includes(makerSlug)).flat().filter((s) => s !== makerSlug));
  return MAKERS.filter((m) => slugs.has(m.slug));
}
