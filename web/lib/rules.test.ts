import { test } from "node:test";
import assert from "node:assert/strict";
import { findHealthClaims, makeSlug, normalizeKenyanPhone, suggestWording } from "./rules";

test("Kenyan phone numbers are normalised", () => {
  assert.equal(normalizeKenyanPhone("0712 345 678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("+254 112 345 678"), "+254112345678");
  assert.equal(normalizeKenyanPhone("712345678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("0812345678"), null);
  assert.equal(normalizeKenyanPhone("12345"), null);
  // audit: typos and other countries are refused instead of turned into a wrong Kenyan number
  assert.equal(normalizeKenyanPhone("07l2345678 call me 0"), null);
  assert.equal(normalizeKenyanPhone("+255 712 345 678"), null);
  assert.equal(normalizeKenyanPhone("+1 712 345 6789"), null);
  assert.equal(normalizeKenyanPhone("0123456789"), null);
  assert.equal(normalizeKenyanPhone("+254 0712 345 678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("00254712345678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("254712345678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("0110 123 456"), "+254110123456");
  assert.equal(normalizeKenyanPhone("(0712) 345-678"), "+254712345678");
});

test("shop links are unique and URL-safe", () => {
  assert.equal(makeSlug("Vera's Botanicals", []), "veras-botanicals");
  assert.equal(makeSlug("Vera's Botanicals", ["veras-botanicals"]), "veras-botanicals-2");
  assert.equal(makeSlug("  !!  ", []), "maker");
});

test("health-claim guardrail catches cure/treat wording, allows 'helps with'", () => {
  assert.deepEqual(findHealthClaims("Helps with a dry, itchy scalp"), []);
  assert.deepEqual(findHealthClaims("Cures eczema fast"), ["cure"]);
  assert.ok(findHealthClaims("A natural treatment for acne").includes("treatment for"));
  assert.ok(findHealthClaims("Mafuta haya yanaponya chunusi").length > 0);
  assert.ok(findHealthClaims("Inatibu ngozi").length > 0);
  assert.deepEqual(findHealthClaims("Treat your lips right with our beeswax balm"), []);
  assert.deepEqual(findHealthClaims("A richer moisture treatment for dry skin"), []);
});

test("suggested wording drops claim sentences and adds 'helps with'", () => {
  const out = suggestWording("Whipped shea butter. Heals eczema and psoriasis fast. Smells of peppermint.", ["Very dry skin", "Sensitive skin"]);
  assert.equal(out, "Whipped shea butter. Smells of peppermint. Helps with very dry skin and sensitive skin.");
  assert.equal(suggestWording("Gentle soap.", []), "Gentle soap.");
});
