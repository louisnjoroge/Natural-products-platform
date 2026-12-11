// Reference data that both the server and the browser can use: places, categories,
// concerns and makers. Products live in lib/catalog.ts (server only).
// These are the built-in lists. Buyer pages on the server read categories and concerns from the
// database instead (lib/catalog.ts getReferenceLists); maker forms use these built-in lists, which
// match the database's starting lists.
import { CONNECTED_MAKERS } from "./connected-makers";
import { AREAS, CATEGORIES, CIRCLES, CONCERNS, MAKERS } from "./sample-data";
import type { Area, Maker } from "./types";

export const DEFAULT_AREA = AREAS[0];

export function getAreas(): Area[] {
  return AREAS;
}
export function getArea(name?: string | null): Area {
  return AREAS.find((a) => a.name === name) ?? DEFAULT_AREA;
}
/** All categories (makers can list in any of them). */
export function getCategories() {
  return CATEGORIES;
}
/**
 * For now buyers only see body, face and hair care. Other categories stay listed and synced,
 * and appear to buyers as soon as their category is switched on (Category.shown).
 */
export function isShownCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.shown !== false;
}
export function getShownCategories() {
  return CATEGORIES.filter((c) => c.shown !== false);
}
export function getConcerns() {
  return CONCERNS;
}
export function getMakers(): Maker[] {
  return [...MAKERS, ...CONNECTED_MAKERS];
}
export function getMaker(slug: string): Maker | undefined {
  return getMakers().find((m) => m.slug === slug);
}
/** The built-in example Circle, between sample makers only (see getCircleCover). */
export function getCirclePartners(makerSlug: string): Maker[] {
  const slugs = new Set(CIRCLES.filter((c) => c.includes(makerSlug)).flat().filter((s) => s !== makerSlug));
  return MAKERS.filter((m) => slugs.has(m.slug));
}
