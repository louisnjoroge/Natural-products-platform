import { test } from "node:test";
import assert from "node:assert/strict";
import { clip, webUrl } from "./text";
import { whatsappLink } from "./format";

test("trimming never cuts an emoji in half, and WhatsApp links never crash", () => {
  const s = "x".repeat(39) + "🌿🌿";
  assert.equal(clip(s, 40), "x".repeat(39) + "🌿");
  assert.equal(s.slice(0, 40).length, 40); // the old way left half an emoji…
  assert.doesNotThrow(() => whatsappLink("254700000000", s.slice(0, 40))); // …which used to crash the page
  assert.equal(webUrl("javascript:alert(1)"), undefined);
  assert.equal(webUrl("https://shop.example/p/1"), "https://shop.example/p/1");
});

test("the buyer's location is rounded to about 100 m", async () => {
  const { roundForPrivacy, routeUrl } = await import("./directions");
  const p = roundForPrivacy({ lat: -1.292066, lng: 36.821946 });
  assert.deepEqual(p, { lat: -1.292, lng: 36.822 });
  assert.ok(routeUrl("car", p, { lat: -1.3, lng: 36.8 }).includes("36.82200,-1.29200"));
});

test("product download: a spreadsheet file that opens safely", async () => {
  const { productsCsv } = await import("./export");
  const csv = productsCsv([{ id: "1", name: 'Shea "Gold" Butter', category: "butters-creams", priceKes: 950, description: "=HYPERLINK(\"x\")",
    ingredients: "", freeFrom: [], concerns: ["very-dry-skin"], availability: "available", availabilityConfirmedAt: "", source: "manual",
    sizePrices: [{ label: "125g", priceKes: 950, inStock: true }, { label: "220g", priceKes: 1700, inStock: false }] }]);
  assert.ok(csv.startsWith("﻿\"Name\""));
  assert.ok(csv.includes('"Shea ""Gold"" Butter"'));
  assert.ok(csv.includes("125g 950; 220g 1700 (sold out)"));
  assert.ok(csv.includes(`"'=HYPERLINK`), "formulas are shown as text, never run");
});

test("a maker's website typed as www.… becomes a working link", async () => {
  const { siteUrl } = await import("./text");
  assert.equal(siteUrl("www.shop.co.ke"), "https://www.shop.co.ke/");
  assert.equal(siteUrl("https://shop.co.ke/about"), "https://shop.co.ke/about");
  assert.equal(siteUrl("javascript:alert(1)"), undefined);
  assert.equal(siteUrl("my shop"), undefined);
});
