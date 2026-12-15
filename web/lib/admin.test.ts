import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { like, splitWords, syncProblem } from "./admin";

const NOW = Date.parse("2026-12-14T12:00:00Z");

test("a website not read for more than a day is a sync problem; makers without a website never are", () => {
  assert.equal(syncProblem({ synced_from: "x.co.ke", last_synced_at: "2026-12-14T00:00:00Z", status: "active" }, NOW), false);
  assert.equal(syncProblem({ synced_from: "x.co.ke", last_synced_at: "2026-12-12T00:00:00Z", status: "active" }, NOW), true);
  assert.equal(syncProblem({ synced_from: "x.co.ke", last_synced_at: null, status: "active" }, NOW), true);
  assert.equal(syncProblem({ synced_from: null, last_synced_at: null, status: "active" }, NOW), false);
  // a locked shop isn't read on purpose, so it isn't a problem
  assert.equal(syncProblem({ synced_from: "x.co.ke", last_synced_at: null, status: "suspended" }, NOW), false);
});

test("product search text can't change the database filter", () => {
  assert.equal(decodeURIComponent(like("shea")), "*shea*");
  assert.equal(decodeURIComponent(like("a,b)or=(x")), "*a b or= x*");
  assert.ok(!decodeURIComponent(like('x"*\\')).includes('"'));
});

// Tripwire (admin plan): the database's master key never appears in the app. Asili uses only the
// public key plus each person's own login; a master key in the code would bypass every rule.
test("no database master key or its name anywhere in the app's code", () => {
  const root = join(__dirname, "..");
  const banned = [/service_role/i, /SERVICE_ROLE/, /sb_secret_/, /SUPABASE_SECRET/i];
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === ".next" || name.startsWith(".")) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|mjs|json)$/.test(name) && !full.endsWith("admin.test.ts")) {
        const text = readFileSync(full, "utf8");
        for (const re of banned) if (re.test(text)) hits.push(`${full}: ${re}`);
      }
    }
  };
  walk(root);
  assert.deepEqual(hits, []);
});

test("concern words: one per comma or line, trimmed, lower case, blanks dropped", () => {
  assert.deepEqual(splitWords(" Dry scalp, MBA,,\n kichwa   kuwasha \n"), ["dry scalp", "mba", "kichwa kuwasha"]);
  assert.deepEqual(splitWords(""), []);
});
