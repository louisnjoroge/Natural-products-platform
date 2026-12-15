// Sums for the admin reports. Pure functions (no database calls) so they can be checked.

export interface ReportProduct {
  maker_id: string; is_published: boolean; hidden_reason: string | null; image_url: string | null;
  categories: { slug: string; name: string; shown: boolean } | null;
}
export interface ReportMaker { id: string; business_name: string; slug: string; status: string; created_at: string }

export interface ShelfRow {
  slug: string; name: string; shelfShown: boolean;
  listed: number; seenByBuyers: number;
  hidden: { awaiting_approval: number; maker_hidden: number; not_on_site: number; admin_hidden: number };
}

/** Per shelf: how many products are listed, how many buyers can actually see, and why the rest are hidden. */
export function shelfSummary(products: ReportProduct[], makers: ReportMaker[]): ShelfRow[] {
  const live = new Set(makers.filter((m) => m.status === "active").map((m) => m.id));
  const rows = new Map<string, ShelfRow>();
  for (const p of products) {
    const c = p.categories ?? { slug: "none", name: "No shelf", shown: false };
    let r = rows.get(c.slug);
    if (!r) {
      r = { slug: c.slug, name: c.name, shelfShown: c.shown, listed: 0, seenByBuyers: 0,
            hidden: { awaiting_approval: 0, maker_hidden: 0, not_on_site: 0, admin_hidden: 0 } };
      rows.set(c.slug, r);
    }
    r.listed++;
    if (p.is_published && c.shown && live.has(p.maker_id)) r.seenByBuyers++;
    const why = p.hidden_reason as keyof ShelfRow["hidden"] | null;
    if (!p.is_published && why && why in r.hidden) r.hidden[why]++;
  }
  return [...rows.values()].sort((a, b) => Number(b.shelfShown) - Number(a.shelfShown) || b.listed - a.listed);
}

/** Live makers where more than half of their published products have no photo (featured picks need one). */
export function makersMissingPhotos(products: ReportProduct[], makers: ReportMaker[]) {
  const out: { maker: ReportMaker; withoutPhoto: number; published: number }[] = [];
  for (const m of makers.filter((x) => x.status === "active")) {
    const mine = products.filter((p) => p.maker_id === m.id && p.is_published);
    const without = mine.filter((p) => !p.image_url).length;
    if (mine.length > 0 && without / mine.length > 0.5) out.push({ maker: m, withoutPhoto: without, published: mine.length });
  }
  return out.sort((a, b) => b.withoutPhoto - a.withoutPhoto);
}

/** Nairobi calendar date (YYYY-MM-DD) for a moment in time. */
export function nairobiDate(t: Date): string {
  return new Date(t.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** New makers per week (weeks start on Monday, Nairobi time), oldest first, empty weeks included. */
export function newMakersPerWeek(makers: ReportMaker[], weeks: number, now = new Date()): { week: string; makers: number }[] {
  const monday = (d: string) => {
    const t = new Date(`${d}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
    return t.toISOString().slice(0, 10);
  };
  const thisWeek = monday(nairobiDate(now));
  const out: { week: string; makers: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const t = new Date(`${thisWeek}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - 7 * i);
    out.push({ week: t.toISOString().slice(0, 10), makers: 0 });
  }
  const index = new Map(out.map((w, i) => [w.week, i]));
  for (const m of makers) {
    const i = index.get(monday(nairobiDate(new Date(m.created_at))));
    if (i !== undefined) out[i].makers++;
  }
  return out;
}

/** One row per day for the last `days` days (Nairobi), zeros where nothing was counted. */
export function fillDays<T extends { day: string }>(rows: T[], days: number, empty: (day: string) => T, now = new Date()): T[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const today = new Date(`${nairobiDate(now)}T00:00:00Z`);
  const out: T[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push(byDay.get(key) ?? empty(key));
  }
  return out;
}
