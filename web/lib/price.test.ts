import { test } from "node:test";
import assert from "node:assert/strict";
import { parseKes } from "./price";

test("prices typed the Kenyan way are read correctly", () => {
  const ok = (s: string, n: number) => assert.deepEqual(parseKes(s), { ok: true, kes: n }, s);
  ok("850", 850);
  ok("Ksh. 850", 850);
  ok("KES.1,000", 1000);
  ok("KES 1 000", 1000);
  ok("ksh850", 850);
  ok("850/=", 850);
  ok("1,800 KES", 1800);
  ok("Sh 450", 450);
  ok("999.50", 1000);
});

test("prices we can't be sure of get a message, not a guess", () => {
  for (const s of ["350-500", "350 to 500", "-200", "0.4", "0", "", "abc", "1.2.3", "50000000", "8,50"]) {
    assert.equal(parseKes(s).ok, false, s);
  }
  const r = parseKes("350-500");
  assert.ok(!r.ok && r.error.includes("Different sizes"));
});
