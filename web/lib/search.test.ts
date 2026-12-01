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
