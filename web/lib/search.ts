// Search and matching rules. These mirror the SQL in supabase/migrations so the app
// behaves the same with sample data and with the real database.
import type { Availability, Concern, Maker, MakerLocation, Product, SearchResult } from "./types";

const STALE_DAYS = 5;
const FILLER = new Set(["and", "the", "for", "with", "my", "is", "are", "ni", "na", "ya", "wa", "kwa", "sana", "very", "have", "has"]);

export const norm = (t: string) => t.toLowerCase();

/** Great-circle distance in km. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** Distance to a maker: the nearest of their area point, pickup points and shops. */
export function makerDistance(m: Maker, lat: number, lng: number): { km: number; via?: MakerLocation } {
  let best: { km: number; via?: MakerLocation } = { km: distanceKm(lat, lng, m.lat, m.lng) };
  for (const l of m.locations ?? []) {
    const d = distanceKm(lat, lng, l.lat, l.lng);
    if (d < best.km) best = { km: d, via: l };
  }
  return best;
}

/** What buyers see: "available"/"low" not confirmed for 5 days becomes "ask". */
export function effectiveAvailability(p: Pick<Product, "availability" | "availabilityConfirmedAt">, now = new Date()): Availability {
  const ageDays = (now.getTime() - new Date(p.availabilityConfirmedAt).getTime()) / 86_400_000;
  if ((p.availability === "available" || p.availability === "low") && ageDays > STALE_DAYS) return "ask";
  return p.availability;
}

/** Trigram similarity (0..1), like PostgreSQL pg_trgm, for typo-tolerant matching. */
export function similarity(a: string, b: string): number {
  const grams = (s: string) => {
    const set = new Set<string>();
    for (const w of norm(s).split(/[^a-z0-9]+/).filter(Boolean)) {
      const padded = `  ${w} `;
      for (let i = 0; i < padded.length - 2; i++) set.add(padded.slice(i, i + 3));
    }
    return set;
  };
  const ga = grams(a);
  const gb = grams(b);
  if (!ga.size || !gb.size) return 0;
  let shared = 0;
  for (const g of ga) if (gb.has(g)) shared++;
  return shared / (ga.size + gb.size - shared);
}

/** Concerns a query describes, e.g. "my scalp is dry and itchy" -> Dry, itchy scalp. */
export function detectConcerns(q: string, concerns: Concern[]): Concern[] {
  const nq = norm(q);
  return concerns.filter((c) =>
    [...c.synonyms, c.name].some((s) => nq.includes(norm(s)) || similarity(nq, s) > 0.45),
  );
}

/** Meaningful words of 3+ letters, minus filler words. */
export function queryWords(q: string): string[] {
  return norm(q).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !FILLER.has(w));
}

function textScore(p: Product, words: string[]): number {
  if (!words.length) return 0;
  const fields: [string, number][] = [[p.name, 1], [p.ingredients, 0.5], [p.description, 0.3]];
  let score = 0;
  for (const w of words) {
    for (const [field, weight] of fields) {
      if (norm(field).split(/[^a-z0-9]+/).some((t) => t.startsWith(w))) score += weight;
    }
  }
  return score / words.length;
}

export interface SearchOptions {
  lat: number;
  lng: number;
  radiusKm?: number;
  limit?: number;
  now?: Date;
}

/**
 * Search by product words or by concern. Best match for what the buyer asked comes first (a
 * product listed for their concern, then how well the words match); when matches are about as
 * good as each other, the nearest maker comes first. Makers further away who deliver countrywide
 * are listed after the nearby ones (their own section). Sold-out items are left out; "ask maker" stays in.
 */
export function searchProducts(
  q: string,
  products: Product[],
  makers: Maker[],
  concerns: Concern[],
  opts: SearchOptions,
): { results: SearchResult[]; concerns: Concern[] } {
  const found = detectConcerns(q, concerns);
  const words = queryWords(q);
  const radius = opts.radiusKm ?? 15;
  const bySlug = new Map(makers.map((m) => [m.slug, m]));

  const results: SearchResult[] = [];
  for (const p of products) {
    const maker = bySlug.get(p.makerSlug);
    if (!maker) continue;
    const availability = effectiveAvailability(p, opts.now);
    if (availability === "out") continue;
    const matchedConcern = found.find((c) => p.concerns.includes(c.slug));
    const text = textScore(p, words);
    const sim = similarity(p.name, q);
    if (!matchedConcern && text === 0 && sim <= 0.3) continue;
    const { km: d, via } = makerDistance(maker, opts.lat, opts.lng);
    const far = d > radius;
    if (far && !maker.deliversCountrywide) continue;
    results.push({ product: { ...p, availability }, maker, distanceKm: d, via, farButDelivers: far, matchedConcern, score: (matchedConcern ? 1 : 0) + text + sim });
  }
  // Matches within 15% of the best one count as equally good (steps of 15%), so distance decides.
  const best = Math.max(0, ...results.map((r) => r.score));
  const tier = (s: number) => (best > 0 ? Math.floor((best - s) / (best * 0.15)) : 0);
  results.sort(
    (a, b) =>
      Number(!!a.farButDelivers) - Number(!!b.farButDelivers) ||
      Number(!!b.matchedConcern) - Number(!!a.matchedConcern) ||
      tier(a.score) - tier(b.score) ||
      a.distanceKm - b.distanceKm,
  );
  return { results: results.slice(0, opts.limit ?? 30), concerns: found };
}

/**
 * Circle cover: when a product is out, offer the nearest in-stock product in the same
 * category from makers in the same Circle (all members must have accepted).
 */
export function circleCover(
  product: Product,
  products: Product[],
  makers: Maker[],
  circles: string[][],
  at: { lat: number; lng: number },
  now?: Date,
): SearchResult[] {
  const partners = new Set(
    circles.filter((c) => c.includes(product.makerSlug)).flat().filter((s) => s !== product.makerSlug),
  );
  const bySlug = new Map(makers.map((m) => [m.slug, m]));
  if (!bySlug.has(product.makerSlug)) return []; // the out-of-stock maker isn't in a usable Circle
  return products
    .filter((p) => partners.has(p.makerSlug) && bySlug.has(p.makerSlug) && p.category === product.category)
    .map((p) => ({ p, availability: effectiveAvailability(p, now) }))
    .filter(({ availability }) => availability === "available" || availability === "low")
    .map(({ p, availability }) => {
      const maker = bySlug.get(p.makerSlug) as Maker; // checked above
      const { km: d, via } = makerDistance(maker, at.lat, at.lng);
      return { product: { ...p, availability }, maker, distanceKm: d, via, score: 0 };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);
}
