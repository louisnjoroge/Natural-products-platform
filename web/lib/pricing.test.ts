import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanSizePrices, firstChoice, normalizePricing, priceForSize, pricingFromColumns, pricingToColumns, priceText, sizesText, withSinglePrice,
} from "./pricing";

const clove = { priceKes: 0, sizePrices: [{ label: "15ml", priceKes: 1000, inStock: true }, { label: "30ml", priceKes: 1800, inStock: false }] };

test("size prices decide the price, top price and size names", () => {
  assert.deepEqual(normalizePricing(clove), {
    priceKes: 1000, priceMaxKes: 1800, sizes: ["15ml", "30ml"],
    sizePrices: [{ label: "15ml", priceKes: 1000, inStock: true }, { label: "30ml", priceKes: 1800, inStock: false }],
  });
  assert.equal(priceText(normalizePricing(clove)), "from KES 1,000");
  assert.equal(sizesText(normalizePricing(clove)), "15ml KES 1,000 · 30ml KES 1,800 (sold out)");
});

test("one rule for odd input wherever it comes from", () => {
  const list = cleanSizePrices([{ label: " 15ml ", priceKes: "999.6" }, { label: "15ML", priceKes: 5 }, { label: "", priceKes: 3 },
    { label: "Big", priceKes: 1e12 }, null, "junk", { label: "x".repeat(39) + "🌿🌿", priceKes: 10 }]);
  assert.deepEqual(list.map((s) => s.label), ["15ml", "x".repeat(39) + "🌿"]);
  assert.equal(list[0].priceKes, 1000);
  assert.equal(cleanSizePrices(Array.from({ length: 40 }, (_, i) => ({ label: `S${i}`, priceKes: i }))).length, 30);
});

test("a single named size keeps its price (website or form)", () => {
  const one = normalizePricing({ priceKes: 0, sizePrices: [{ label: "250ml", priceKes: 500, inStock: true }] });
  assert.deepEqual(one, { priceKes: 500, priceMaxKes: undefined, sizes: ["250ml"], sizePrices: [{ label: "250ml", priceKes: 500, inStock: true }] });
  assert.deepEqual(withSinglePrice(one, 550).sizePrices, [{ label: "250ml", priceKes: 550, inStock: true }]);
  assert.deepEqual(withSinglePrice({ priceKes: 400, priceMaxKes: 900, sizes: ["S", "L"] }, 450), { priceKes: 450, priceMaxKes: 900, sizes: ["S", "L"] });
  assert.deepEqual(withSinglePrice(undefined, 300), { priceKes: 300 });
});

test("saved to the database and read back unchanged", () => {
  const cols = pricingToColumns(clove);
  assert.deepEqual(cols, { price_kes: 1000, price_max_kes: 1800, sizes: ["15ml", "30ml"],
    size_prices: [{ label: "15ml", price_kes: 1000, in_stock: true }, { label: "30ml", price_kes: 1800, in_stock: false }] });
  assert.deepEqual(pricingFromColumns({ ...cols, size_prices: cols.size_prices.map((r) => ({ ...r, price_kes: String(r.price_kes) })) }), normalizePricing(clove));
});

test("the basket gets the exact price of the chosen size", () => {
  const p = normalizePricing(clove);
  assert.equal(firstChoice(p), "15ml");
  assert.deepEqual(priceForSize(p, "30ml"), { priceKes: 1800, priceMaxKes: undefined });
  assert.deepEqual(priceForSize(p, undefined), { priceKes: 1000, priceMaxKes: 1800 });
});
