import { test } from "node:test";
import assert from "node:assert/strict";
import { findHealthClaims, makeSlug, normalizeKenyanPhone } from "./rules";

test("Kenyan phone numbers are normalised", () => {
  assert.equal(normalizeKenyanPhone("0712 345 678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("+254 112 345 678"), "+254112345678");
  assert.equal(normalizeKenyanPhone("712345678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("0812345678"), null);
  assert.equal(normalizeKenyanPhone("12345"), null);
});

test("shop links are unique and URL-safe", () => {
  assert.equal(makeSlug("Vera's Botanicals", []), "veras-botanicals");
  assert.equal(makeSlug("Vera's Botanicals", ["veras-botanicals"]), "veras-botanicals-2");
  assert.equal(makeSlug("  !!  ", []), "maker");
});

test("health-claim guardrail catches cure/treat wording, allows 'helps with'", () => {
  assert.deepEqual(findHealthClaims("Helps with a dry, itchy scalp"), []);
  assert.deepEqual(findHealthClaims("Cures eczema fast"), ["cure"]);
  assert.ok(findHealthClaims("A natural treatment for acne").includes("treat"));
  assert.ok(findHealthClaims("Mafuta haya yanaponya chunusi").length > 0);
  assert.ok(findHealthClaims("Inatibu ngozi").length > 0);
});
