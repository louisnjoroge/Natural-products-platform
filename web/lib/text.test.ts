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
