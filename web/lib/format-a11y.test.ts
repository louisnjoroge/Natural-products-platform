import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast, readableOnWhite } from "./format";

test("maker colours are darkened only as much as needed for readable white text", () => {
  assert.equal(readableOnWhite("#1E5B3F"), "#1e5b3f"); // already fine: unchanged
  const fixed = readableOnWhite("#C9772B"); // turmeric: too light for white text
  assert.notEqual(fixed, "#c9772b");
  assert.ok(contrast("#ffffff", fixed) >= 4.5);
  assert.equal(readableOnWhite("not-a-colour"), "#1e5b3f");
  assert.equal(readableOnWhite(undefined), "#1e5b3f");
});
