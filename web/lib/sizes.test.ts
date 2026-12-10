import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSizePrices } from "./sizes";

test("a maker's own sizes and prices", () => {
  const r = buildSizePrices([{ label: "15ml", price: "1,000" }, { label: " 30ml ", price: "KES 1800" }, { label: "", price: "" }]);
  assert.deepEqual(r, {
    ok: true,
    sizePrices: [{ label: "15ml", priceKes: 1000, inStock: true }, { label: "30ml", priceKes: 1800, inStock: true }],
    sizes: ["15ml", "30ml"], priceKes: 1000, priceMaxKes: 1800,
  });
});

test("same price for every size has no range", () => {
  const r = buildSizePrices([{ label: "Small", price: "500" }, { label: "Large", price: "500" }]);
  assert.equal(r.ok && r.priceMaxKes, undefined);
});

test("clear messages for missing pieces", () => {
  assert.match((buildSizePrices([{ label: "15ml", price: "1000" }]) as { error: string }).error, /at least two/);
  assert.match((buildSizePrices([{ label: "15ml", price: "1000" }, { label: "", price: "900" }]) as { error: string }).error, /name/);
  assert.match((buildSizePrices([{ label: "15ml", price: "1000" }, { label: "30ml", price: "" }]) as { error: string }).error, /price in KES for 30ml/);
  assert.match((buildSizePrices([{ label: "15ml", price: "1000" }, { label: "15ML", price: "900" }]) as { error: string }).error, /twice/);
});
