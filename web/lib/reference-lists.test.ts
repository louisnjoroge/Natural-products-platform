import { test, before } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
globalThis.fetch = (async (u: string | URL) => {
  const url = String(u);
  const json = url.includes("/areas?") ? [{ name: "Ruiru", city: "Kiambu", lat: "-1.15", lng: 36.96 }]
    : url.includes("/categories?") ? [{ slug: "soaps", name: "Soaps", shown: true }]
    : [{ slug: "new-concern", name: "A new concern", synonyms: null, see_doctor_note: false }];
  return new Response(JSON.stringify(json), { status: 200 });
}) as typeof fetch;

let mod: typeof import("./reference-lists");
before(async () => { mod = await import("./reference-lists"); });

test("maker pages and buyer pages get the database's lists (a new area or concern just works)", async () => {
  const l = await mod.loadReferenceLists();
  assert.deepEqual(l.areas, [{ name: "Ruiru", city: "Kiambu", lat: -1.15, lng: 36.96 }]);
  assert.equal(l.concerns[0].slug, "new-concern");
  assert.deepEqual(l.concerns[0].synonyms, []);
});
