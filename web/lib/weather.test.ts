import { test } from "node:test";
import assert from "node:assert/strict";
import { concernsForWeather, featuredConcernOrder, parseOpenMeteo, seasonConcerns, weatherUrl } from "./weather";
import { hash, nairobiDay, nairobiDayIndex, pickFeatured, rotateWindow } from "./featured";
import type { Maker, Product } from "./types";
import { CONCERNS, MAKERS, PRODUCTS } from "./sample-data";

const base = { tempC: 24, humidity: 55, maxC: 26, minC: 14, rainMm: 5, uvMax: 8 };

test("dry air -> dry skin first, with a plain reason", () => {
  const c = concernsForWeather({ ...base, humidity: 30, rainMm: 0 }, "Nakuru");
  assert.equal(c[0].slug, "very-dry-skin");
  assert.equal(c[0].reason, "Dry air in Nakuru today · humidity down to 30%");
  assert.ok(c.some((x) => x.slug === "chapped-lips"));
});

test("humid heat on the coast -> body odour", () => {
  const c = concernsForWeather({ ...base, humidity: 78, maxC: 32, rainMm: 2 }, "Mombasa");
  assert.equal(c[0].slug, "body-odour");
  assert.match(c[0].reason, /Hot and humid in Mombasa · 32°C/);
});

test("cold nights -> dry skin / lips / eczema-prone", () => {
  const c = concernsForWeather({ ...base, minC: 7 }, "Nyeri");
  assert.equal(c[0].slug, "very-dry-skin");
  assert.ok(c.some((x) => x.slug === "eczema-prone-skin"));
});

test("wet spell -> itchy scalp, dandruff", () => {
  const c = concernsForWeather({ ...base, humidity: 85, rainMm: 40 }, "Kisumu");
  assert.equal(c[0].slug, "dry-itchy-scalp");
});

test("mild weather gives nothing from the weather; the season fills in", () => {
  assert.deepEqual(concernsForWeather(base, "Kilimani"), []);
  const order = featuredConcernOrder(base, "Kilimani", new Date("2026-12-10"));
  assert.equal(order[0].source, "season");
  assert.equal(order[0].reason, "Short rains in Kenya");
  assert.equal(seasonConcerns(new Date("2027-02-01"))[0].reason, "Hot, dry season in Kenya");
  assert.equal(seasonConcerns(new Date("2026-04-10"))[0].slug, "dry-itchy-scalp");
  assert.equal(featuredConcernOrder(null, "X", new Date("2026-07-01"))[0].reason, "Cool, dry season in Kenya");
});

test("Open-Meteo reading: today is the last day; rain adds up over past days", () => {
  const w = parseOpenMeteo({
    current: { temperature_2m: 27.1, relative_humidity_2m: 33 },
    daily: { temperature_2m_max: [26, 27, 28, 29], temperature_2m_min: [12, 13, 12, 11], precipitation_sum: [0, 1.5, 0, 0.5], uv_index_max: [11, 11, 12, 12.3] },
  })!;
  assert.deepEqual(w, { tempC: 27.1, humidity: 33, maxC: 29, minC: 11, rainMm: 2, uvMax: 12.3 });
  const w2 = parseOpenMeteo({
    current: { temperature_2m: 20, relative_humidity_2m: 80 },
    daily: { temperature_2m_max: [27], temperature_2m_min: [13], precipitation_sum: [0], uv_index_max: [11], relative_humidity_2m_min: [28] },
  })!;
  assert.equal(w2.humidity, 28, "uses the day's lowest humidity, not the morning reading");
  assert.equal(parseOpenMeteo({}), null);
  assert.ok(weatherUrl(-1.29, 36.79).includes("past_days=3"));
});

// Small world for fairness tests: 6 makers near Kilimani, 2 products each with photos, all for dry skin.
const area = { name: "Kilimani", lat: -1.2895, lng: 36.785 };
const fakeMakers: Maker[] = Array.from({ length: 6 }, (_, i) => ({
  ...MAKERS[0], slug: `maker-${i}`, businessName: `Maker ${i}`, lat: area.lat + i * 0.001, lng: area.lng, deliversCountrywide: false, locations: undefined,
}));
const fakeProducts: Product[] = fakeMakers.flatMap((m, i) => [0, 1].map((j) => ({
  ...PRODUCTS[0], id: `${m.slug}-p${j}`, makerSlug: m.slug, concerns: ["very-dry-skin"], imageUrl: `https://img/${i}-${j}.jpg`,
  availability: "available" as const, availabilityConfirmedAt: new Date().toISOString(),
})));
const dry = [{ slug: "very-dry-skin", reason: "r", source: "weather" as const }];
const pick = (dayIndex: number, products = fakeProducts, max = 4) =>
  pickFeatured({ order: dry, concerns: CONCERNS, products, makers: fakeMakers, area, dayIndex, max });

test("featured picks: one per maker, never sold out, same for everyone on a day", () => {
  const f = pick(100)!;
  const makers = f.picks.map((r) => r.maker.slug);
  assert.equal(makers.length, 4);
  assert.equal(new Set(makers).size, 4);
  assert.ok(f.picks.every((r) => r.product.availability !== "out" && r.product.concerns.includes("very-dry-skin")));
  assert.deepEqual(pick(100)!.picks.map((r) => r.product.id), f.picks.map((r) => r.product.id));
});

test("fair turns: every maker shown within ceil(n/k) days, equal counts over a full cycle", () => {
  const counts = new Map<string, number>();
  // 6 makers, 4 per day -> cycle of 3 days covers 12 slots = 2 turns each.
  for (let d = 0; d < 3; d++) for (const r of pick(500 + d)!.picks) counts.set(r.maker.slug, (counts.get(r.maker.slug) ?? 0) + 1);
  assert.equal(counts.size, 6);
  assert.ok([...counts.values()].every((c) => c === 2), JSON.stringify([...counts]));
});

test("a maker just shown waits while others take their turn", () => {
  const w = (d: number) => rotateWindow(["a", "b", "c", "d", "e"], d, 2);
  assert.deepEqual(w(0), ["a", "b"]);
  assert.deepEqual(w(1), ["c", "d"]);
  assert.deepEqual(w(2), ["e", "a"]);
  assert.deepEqual(rotateWindow(["a", "b"], 7, 4), ["a", "b"]);
});

test("each maker's products also take turns", () => {
  const seen = new Set<string>();
  for (let d = 0; d < 6; d++) for (const r of pick(900 + d)!.picks) seen.add(r.product.id);
  assert.equal(seen.size, 12, "all 12 products appear over a few days");
});

test("only products with a photo can be featured", () => {
  const noPhotos = fakeProducts.map((p, i) => (i < 8 ? { ...p, imageUrl: undefined } : p)); // only makers 4 and 5 keep photos
  const f = pick(3, noPhotos)!;
  assert.deepEqual(f.picks.map((r) => r.maker.slug).sort(), ["maker-4", "maker-5"]);
  assert.equal(pick(3, fakeProducts.map((p) => ({ ...p, imageUrl: undefined }))), null);
});

test("a concern with too few makers is skipped for the next one", () => {
  const order = [{ slug: "chapped-lips", reason: "x", source: "weather" as const }, ...dry];
  const f = pickFeatured({ order, concerns: CONCERNS, products: fakeProducts, makers: fakeMakers, area, dayIndex: 1 });
  assert.equal(f?.concern.slug, "very-dry-skin");
});

test("helpers", () => {
  assert.equal(hash("a"), hash("a"));
  assert.notEqual(hash("a"), hash("b"));
  assert.equal(nairobiDay(new Date("2026-12-09T22:30:00Z")), "2026-12-10");
  assert.equal(nairobiDayIndex(new Date("2026-12-09T22:30:00Z")) - nairobiDayIndex(new Date("2026-12-09T20:00:00Z")), 1);
});

test("fair turns: no maker twice in a day, and the queue is the same whatever the concern (audit)", () => {
  const five = ["a", "b", "c", "d", "e"];
  for (let d = 0; d < 10; d++) {
    const w = rotateWindow(five, d, 4);
    assert.equal(new Set(w).size, 4, `day ${d}: ${w}`);
  }
  const counts = new Map<string, number>();
  for (let d = 0; d < 5; d++) for (const s of rotateWindow(five, d, 4)) counts.set(s, (counts.get(s) ?? 0) + 1);
  assert.ok([...counts.values()].every((c) => c === 4), "over 5 days each of 5 makers gets 4 turns");
});
