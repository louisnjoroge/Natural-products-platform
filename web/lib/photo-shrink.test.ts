// Shrinking on the phone: big photos fit within 1600 px, keeping their shape; small ones stay as they are.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitWithin } from "./photo-shrink";

test("a camera photo fits within 1600 px, keeping its shape", () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 1200, height: 1600 });
});

test("a small photo is never enlarged; odd sizes stay at least 1 px", () => {
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(0, 0), { width: 1, height: 1 });
});
