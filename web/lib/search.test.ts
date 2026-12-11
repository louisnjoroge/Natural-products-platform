import { test } from "node:test";
import assert from "node:assert/strict";
import { CIRCLES, CONCERNS, MAKERS, PRODUCTS } from "./sample-data";
import { circleCover, detectConcerns, effectiveAvailability, searchProducts, similarity } from "./search";

const KILIMANI = { lat: -1.2895, lng: 36.785 };
const run = (q: string) => searchProducts(q, PRODUCTS, MAKERS, CONCERNS, KILIMANI);

test("search by concern puts concern matches first", () => {
  const { results, concerns } = run("my scalp is dry and itchy");
  assert.equal(concerns[0]?.slug, "dry-itchy-scalp");
  assert.ok(results.length >= 3);
  assert.ok(results.slice(0, 3).every((r) => r.matchedConcern?.slug === "dry-itchy-scalp"));
});

test("Swahili phrasing is understood", () => {
  assert.ok(detectConcerns("ngozi kavu sana", CONCERNS).some((c) => c.slug === "very-dry-skin"));
});

test("sold-out products are hidden; in-stock ones shown", () => {
  const names = run("goat milk soap").results.map((r) => r.product.name);
  assert.ok(!names.includes("Goat Milk & Honey Bar"));
  assert.ok(names.includes("Whipped Goat Milk & Shea Soap"));
});

test("typos still find products", () => {
  assert.ok(run("lavendar butter").results.some((r) => r.product.name === "Lavender Body Butter"));
  assert.ok(similarity("lavendar", "lavender") > 0.3);
});

test("filler-only queries return nothing", () => {
  assert.equal(run("ya na").results.length, 0);
});

test("stock not confirmed for 5+ days shows as 'ask'", () => {
  const old = new Date(Date.now() - 6 * 86_400_000).toISOString();
  assert.equal(effectiveAvailability({ availability: "available", availabilityConfirmedAt: old }), "ask");
  assert.equal(effectiveAvailability({ availability: "out", availabilityConfirmedAt: old }), "out");
});

test("Circle cover offers a partner's product, nearest first", () => {
  const bar = PRODUCTS.find((p) => p.id === "goat-milk-honey-bar")!;
  const cover = circleCover(bar, PRODUCTS, MAKERS, CIRCLES, KILIMANI);
  assert.ok(cover.length >= 1);
  assert.ok(cover.every((c) => ["wendys-naturals", "amani-soapworks"].includes(c.maker.slug)));
  assert.ok(cover[0].distanceKm <= cover[cover.length - 1].distanceKm);
});

test("makers far away who deliver countrywide appear after nearby makers", () => {
  const { results } = run("stretch marks");
  const far = results.find((r) => r.maker.slug === "rift-valley-botanicals");
  assert.ok(far?.farButDelivers, "Nakuru maker should show for a Kilimani buyer");
  const firstFar = results.findIndex((r) => r.farButDelivers);
  assert.ok(results.slice(firstFar).every((r) => r.farButDelivers), "nearby results come first");
});

test("new concerns are understood (Swahili too)", () => {
  assert.ok(detectConcerns("michirizi tumboni", CONCERNS).some((c) => c.slug === "stretch-marks"));
  assert.ok(detectConcerns("my lips are cracked", CONCERNS).some((c) => c.slug === "chapped-lips"));
});

test("distance uses the nearest pickup point or shop", () => {
  const westlands = { lat: -1.2665, lng: 36.804 };
  const { results } = searchProducts("baobab oil", PRODUCTS, MAKERS, CONCERNS, westlands);
  const r = results.find((x) => x.maker.slug === "mama-wanjiku-naturals");
  assert.ok(r?.via?.kind === "shop", "Westlands shop should be the nearest place");
  assert.ok(r!.distanceKm < 0.5);
});

test("best match for the buyer's words first; equally good matches go nearest first (owner decision)", () => {
  const base = { ...PRODUCTS[0], availability: "available" as const, availabilityConfirmedAt: new Date().toISOString() };
  const near = MAKERS[0], far = { ...MAKERS[1], lat: near.lat + 0.05, lng: near.lng, locations: [], deliversCountrywide: false };
  const products = [
    { ...base, id: "far-exact", makerSlug: far.slug, name: "Goat Milk Soap", concerns: [], description: "" },
    { ...base, id: "near-partial", makerSlug: near.slug, name: "Milk Bath Bar", concerns: [], description: "" },
    { ...base, id: "near-exact", makerSlug: near.slug, name: "Goat Milk Soap 100g", concerns: [], description: "" }, // almost the same match
  ];
  const ids = searchProducts("goat milk soap", products, [near, far], CONCERNS, { lat: near.lat, lng: near.lng }).results.map((r) => r.product.id);
  assert.deepEqual(ids.slice(0, 2), ["near-exact", "far-exact"], "equal best matches: nearest first");
  assert.ok(ids.indexOf("far-exact") < ids.indexOf("near-partial"), "a better match beats a nearer, weaker one");
});
