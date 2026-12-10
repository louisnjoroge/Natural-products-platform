// "Popular now" on the shop home: the concern today's weather points to, with picks from
// several makers. Fair by design: one product per maker, order rotates daily, nothing is paid.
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

export function pickFeatured(opts: {
  order: FeaturedConcern[];
  concerns: Concern[];
  products: Product[];        // already limited to categories shown to buyers
  makers: Maker[];
  area: { name: string; lat: number; lng: number };
  day: string;                // e.g. "2026-12-10" (Nairobi time)
  max?: number;               // picks to show
  minPicks?: number;          // a concern needs at least this many makers to be featured
  radiusKm?: number;
}): Featured | null {
  const { order, concerns, products, makers, area, day, max = 4, minPicks = 2, radiusKm = 15 } = opts;
  const bySlug = new Map(makers.map((m) => [m.slug, m]));

  for (const fc of order) {
    const concern = concerns.find((c) => c.slug === fc.slug);
    if (!concern) continue;
    // Eligible: listed for this concern, not sold out, maker nearby or delivering countrywide.
    const perMaker = new Map<string, SearchResult[]>();
    for (const p of products) {
      if (!p.concerns.includes(fc.slug)) continue;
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

    // One product per maker, rotating daily; prefer products with a photo.
    const picks = [...perMaker.entries()].map(([slug, rs]) => {
      const withPhoto = rs.filter((r) => r.product.imageUrl);
      const pool = (withPhoto.length ? withPhoto : rs).sort((a, b) => a.product.id.localeCompare(b.product.id));
      return { slug, r: pool[hash(`${day}|${fc.slug}|${slug}`) % pool.length] };
    });
    // Makers order: nearby before countrywide, then a daily shuffle so every maker gets turns at the top.
    picks.sort((a, b) =>
      Number(!!a.r.farButDelivers) - Number(!!b.r.farButDelivers)
      || hash(`${day}|${area.name}|${a.slug}`) - hash(`${day}|${area.name}|${b.slug}`));

    return { concern, reason: fc.reason, source: fc.source, picks: picks.slice(0, max).map((x) => x.r) };
  }
  return null;
}

/** Today's date in Nairobi, e.g. "2026-12-10". */
export function nairobiDay(now = new Date()): string {
  return new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
