// Featured problem on the shop home ("Good for today's weather" / "Suits the season"): the concern
// the weather points to, with picks from several makers. Fair by design: products with photos only,
// one per maker, makers take equal turns in a fixed queue, nothing is paid.
import { effectiveAvailability, makerDistance } from "./search";
import type { FeaturedConcern } from "./weather";
import type { Concern, Maker, Product, SearchResult } from "./types";

export interface Featured {
  concern: Concern;
  reason: string;
  source: "weather" | "season";
  picks: SearchResult[];
}

/** Small stable hash so the daily order is the same for everyone in a town on a given day. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Fair turns: makers stand in one fixed queue (order from a stable hash of their name, so a new
 * maker just joins it, and the queue is the same whatever today's concern is). Each day the window
 * of k picks moves on by k, so no maker is shown twice in a day, every maker is shown within
 * ceil(n / k) days, and over n days every maker gets exactly k turns.
 */
export function rotateWindow<T>(items: T[], dayIndex: number, k: number): T[] {
  const n = items.length;
  if (n <= k) return [...items];
  const start = (((dayIndex * k) % n) + n) % n;
  return Array.from({ length: k }, (_, i) => items[(start + i) % n]);
}

export function pickFeatured(opts: {
  order: FeaturedConcern[];
  concerns: Concern[];
  products: Product[];        // already limited to categories shown to buyers
  makers: Maker[];
  area: { name: string; lat: number; lng: number };
  dayIndex: number;           // days since 1970 in Nairobi time (see nairobiDayIndex)
  max?: number;               // picks to show
  minPicks?: number;          // a concern needs at least this many makers to be featured
  radiusKm?: number;
}): Featured | null {
  const { order, concerns, products, makers, area, dayIndex, max = 4, minPicks = 2, radiusKm = 15 } = opts;
  const bySlug = new Map(makers.map((m) => [m.slug, m]));

  for (const fc of order) {
    const concern = concerns.find((c) => c.slug === fc.slug);
    if (!concern) continue;
    // Eligible: listed for this concern, has a photo, not sold out, maker nearby or delivering countrywide.
    const perMaker = new Map<string, SearchResult[]>();
    for (const p of products) {
      if (!p.concerns.includes(fc.slug) || !p.imageUrl) continue;
      const availability = effectiveAvailability(p);
      if (availability === "out") continue;
      const maker = bySlug.get(p.makerSlug);
      if (!maker) continue;
      const { km, via } = makerDistance(maker, area.lat, area.lng);
      const far = km > radiusKm;
      if (far && !maker.deliversCountrywide) continue;
      const r: SearchResult = { product: { ...p, availability }, maker, distanceKm: km, via, farButDelivers: far, score: 0 };
      perMaker.set(maker.slug, [...(perMaker.get(maker.slug) ?? []), r]);
    }
    if (perMaker.size < minPicks) continue;

    // One product per maker; each maker's products also take turns day by day.
    const entries = [...perMaker.entries()].map(([slug, rs]) => {
      const pool = rs.sort((a, b) => a.product.id.localeCompare(b.product.id));
      return { slug, r: pool[dayIndex % pool.length] };
    });
    // Fixed queue per group (nearby makers first, then countrywide), window moves daily.
    const queue = (far: boolean) => entries
      .filter((e) => !!e.r.farButDelivers === far)
      .sort((a, b) => hash(a.slug) - hash(b.slug) || a.slug.localeCompare(b.slug)); // same queue for every concern
    const nearby = rotateWindow(queue(false), dayIndex, max);
    const countrywide = rotateWindow(queue(true), dayIndex, Math.max(0, max - nearby.length));
    const picks = [...nearby, ...countrywide].slice(0, max).map((e) => e.r);
    if (picks.length < minPicks) continue;

    return { concern, reason: fc.reason, source: fc.source, picks };
  }
  return null;
}

/** Today's date in Nairobi, e.g. "2026-12-10". */
export function nairobiDay(now = new Date()): string {
  return new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Days since 1 Jan 1970 in Nairobi time: the "turn number" for fair rotation. */
export function nairobiDayIndex(now = new Date()): number {
  return Math.floor((now.getTime() + 3 * 3600 * 1000) / 86_400_000);
}
