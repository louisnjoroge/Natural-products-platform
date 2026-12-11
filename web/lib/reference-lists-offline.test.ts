import { test, before } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
globalThis.fetch = (async () => { throw new TypeError("offline"); }) as typeof fetch;

let mod: typeof import("./reference-lists");
before(async () => { mod = await import("./reference-lists"); });

test("if the database can't be reached, the built-in lists are used", async () => {
  assert.equal(await mod.loadReferenceLists(), mod.BUILT_IN_LISTS);
});
