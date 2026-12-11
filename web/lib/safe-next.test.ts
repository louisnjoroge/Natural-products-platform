import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "./safe-next";

test("after login, only pages on Asili itself", () => {
  assert.equal(safeNext("/sell/import"), "/sell/import");
  assert.equal(safeNext("/sell/edit/abc?x=1#top"), "/sell/edit/abc?x=1#top");
  for (const bad of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "javascript:alert(1)",
    "evil.com", "/%5C%5Cevil.com/../..", "/\tevil", "", null, undefined]) {
    const out = safeNext(bad as string);
    assert.ok(out.startsWith("/") && !out.startsWith("//") && !out.includes("evil.com") || out === "/sell", `${bad} -> ${out}`);
  }
  assert.equal(safeNext("//evil.com"), "/sell");
  assert.equal(safeNext("/\\evil.com"), "/sell");
});
