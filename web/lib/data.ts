// Reference data that both the server and the browser can use: places, categories,
// concerns and makers. Products live in lib/catalog.ts (server only).
// When Supabase is connected, these read from the database with the same signatures.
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
export function getCategories() {
  return CATEGORIES;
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
export function getCirclePartners(makerSlug: string): Maker[] {
  const slugs = new Set(CIRCLES.filter((c) => c.includes(makerSlug)).flat().filter((s) => s !== makerSlug));
  return MAKERS.filter((m) => slugs.has(m.slug));
}
