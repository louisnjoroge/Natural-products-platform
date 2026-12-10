import { test } from "node:test";
import assert from "node:assert/strict";
import { concernsForWeather, featuredConcernOrder, parseOpenMeteo, seasonConcerns, weatherUrl } from "./weather";
import { hash, nairobiDay, pickFeatured } from "./featured";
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

test("featured picks: one per maker, never sold out, same for everyone on a day", () => {
  const area = { name: "Kilimani", lat: -1.2895, lng: 36.785 };
  const order = [{ slug: "very-dry-skin", reason: "r", source: "weather" as const }];
  const args = { order, concerns: CONCERNS, products: PRODUCTS, makers: MAKERS, area, day: "2026-12-10", minPicks: 1 };
  const f = pickFeatured(args)!;
  assert.ok(f, "expected a featured concern from the sample data");
  const makers = f.picks.map((r) => r.maker.slug);
  assert.equal(new Set(makers).size, makers.length);
  assert.ok(f.picks.every((r) => r.product.availability !== "out" && r.product.concerns.includes("very-dry-skin")));
  assert.deepEqual(pickFeatured(args)!.picks.map((r) => r.product.id), f.picks.map((r) => r.product.id));
});

test("a concern with too few makers is skipped for the next one", () => {
  const area = { name: "Kilimani", lat: -1.2895, lng: 36.785 };
  const order = [{ slug: "no-such-products", reason: "x", source: "weather" as const }, { slug: "very-dry-skin", reason: "y", source: "season" as const }];
  const f = pickFeatured({ order, concerns: [...CONCERNS, { slug: "no-such-products", name: "None", synonyms: [], seeDoctorNote: false }], products: PRODUCTS, makers: MAKERS, area, day: "d", minPicks: 1 });
  assert.equal(f?.concern.slug, "very-dry-skin");
});

test("helpers", () => {
  assert.equal(hash("a"), hash("a"));
  assert.notEqual(hash("a"), hash("b"));
  assert.equal(nairobiDay(new Date("2026-12-09T22:30:00Z")), "2026-12-10");
});
