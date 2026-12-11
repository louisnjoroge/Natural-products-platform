import { test } from "node:test";
import assert from "node:assert/strict";
import { fromWebsite, websiteProduct } from "./to-asili";
import { toReviewItems } from "./core";
import { mapWooProducts } from "./woocommerce";

test("a website product becomes the same Asili product whether saved to the database or shown directly", () => {
  const [item] = toReviewItems(mapWooProducts([{ id: 7, name: "Clove Oil", type: "simple", is_in_stock: true,
    prices: { price: "100000", currency_minor_unit: 2 }, categories: [{ name: "Essential oils", slug: "essential-oils" }],
    permalink: "https://shop.example/p/7", description: "Warm scent. Helps with acne." }]));
  const saved = fromWebsite(item);
  assert.equal(saved.priceKes, 1000);
  assert.equal(saved.externalId, "7");
  const shown = websiteProduct("mugzies-naturals", saved, "2026-12-11T00:00:00Z");
  assert.equal(shown.id, "mugzies-naturals-7");
  assert.equal(shown.priceKes, saved.priceKes);
  assert.deepEqual(shown.concerns, saved.concerns);
  assert.equal(shown.concernsFromMaker, false, "Asili's guess, shown as a suggestion");
  assert.equal(shown.sourceUrl, "https://shop.example/p/7");
});
