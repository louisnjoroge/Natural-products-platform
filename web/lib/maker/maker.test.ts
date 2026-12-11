// Tests for the maker's login and saves, with a pretend database (no network needed).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

// A pretend phone: browser storage and the page's address.
const storage = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  },
  location: { origin: "https://asili.test" },
};

// A pretend database: each test says how to answer; every call is recorded.
type Call = { method: string; url: string; body?: unknown; auth?: string };
let calls: Call[] = [];
let answer: (c: Call) => { status?: number; json?: unknown } = () => ({ json: [] });
globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
  const c: Call = {
    method: init?.method ?? "GET", url: String(input),
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
    auth: (init?.headers as Record<string, string> | undefined)?.Authorization,
  };
  calls.push(c);
  const r = answer(c);
  return new Response(r.json === undefined ? null : JSON.stringify(r.json), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;

type Mod = typeof import("../maker-store");
let store: Mod["store"];
let storeMode: Mod["storeMode"];
before(async () => {
  const m = await import("../maker-store"); // after the pretend phone and database are set up
  store = m.store;
  storeMode = m.storeMode;
});
const token = (id = "u1") => ({ access_token: `tok-${id}`, refresh_token: "r1", expires_in: 3600, user: { id } });
const shopRow = { id: "shop1", slug: "test-soaps", business_name: "Test Soaps", tagline: null, whatsapp: "254700000101", makes: [],
  website_url: null, delivers_countrywide: false, terms_accepted_at: "", created_at: "", areas: { name: "Kilimani" }, maker_locations: [] };
const refs = (c: Call) =>
  c.url.includes("/areas?") ? { json: [{ id: 1, name: "Kilimani" }] }
  : c.url.includes("/categories?") ? { json: [{ id: 1, slug: "soaps" }] }
  : c.url.includes("/concerns?") ? { json: [{ id: 7, slug: "dry-skin" }, { id: 8, slug: "eczema" }] }
  : c.url.includes("/makers?owner_id") ? { json: [shopRow] }
  : null;

async function logIn() {
  answer = () => ({ json: token() });
  await store.verifyCode("+254700000101", "123456");
  calls = [];
}

beforeEach(() => { storage.clear(); calls = []; });

test("uses the database when it's connected", () => assert.equal(storeMode, "db"));

test("logging in keeps the login on this phone; logging out ends it on Asili's side too", async () => {
  await logIn();
  assert.deepEqual(await store.getSession(), { phone: "+254700000101", since: (await store.getSession())!.since });
  answer = () => ({ status: 204 });
  await store.signOut();
  assert.ok(calls.some((c) => c.url.includes("/auth/v1/logout") && c.auth === "Bearer tok-u1"), "logout sent to Asili");
  assert.equal(await store.getSession(), null);
  assert.ok(!storage.get("asili.auth")!.includes("tok-u1"), "keys forgotten on the phone");
});

test("an expired login says so and is cleared", async () => {
  await logIn();
  const a = JSON.parse(storage.get("asili.auth")!);
  storage.set("asili.auth", JSON.stringify({ ...a, expiresAt: Date.now() - 1000 }));
  answer = (c) => (c.url.includes("grant_type=refresh_token") ? { status: 400, json: { msg: "Invalid Refresh Token" } } : { json: [] });
  await assert.rejects(store.getShop(), /login has expired/);
  assert.equal(await store.getSession(), null);
});

test("saving pickup points: the new list is added before the old one is removed", async () => {
  await logIn();
  answer = (c) => refs(c) ?? (c.method === "POST" ? { json: [{ id: "loc-new" }] } : { status: 204 });
  await store.saveLocations([{ kind: "pickup", name: "New point", address: "", area: "Kilimani", lat: -1.29, lng: 36.78 }]);
  const writes = calls.filter((c) => c.method !== "GET" && c.url.includes("maker_locations")).map((c) => `${c.method} ${c.url.split("/rest/v1/")[1]}`);
  assert.deepEqual(writes, ["POST maker_locations?select=id", "DELETE maker_locations?maker_id=eq.shop1&id=not.in.(loc-new)"]);
});

test("if adding pickup points fails, the old ones are never removed", async () => {
  await logIn();
  answer = (c) => refs(c) ?? (c.method === "POST" ? { status: 500, json: { message: "boom" } } : { status: 204 });
  await assert.rejects(store.saveLocations([{ kind: "pickup", name: "New", address: "", area: "Kilimani", lat: 0, lng: 0 }]));
  assert.ok(!calls.some((c) => c.method === "DELETE"), "nothing deleted");
});

const product = { id: "p1", name: "Bar", category: "soaps", priceKes: 450, description: "", ingredients: "", freeFrom: [],
  concerns: ["dry-skin"], availability: "available" as const, availabilityConfirmedAt: "", source: "manual" as const,
  sizePrices: [{ label: "100g", priceKes: 450, inStock: true }, { label: "200g", priceKes: 800, inStock: false }] };

test("editing a product: prices saved by the one pricing rule; 'helps with' added before old ones go", async () => {
  await logIn();
  answer = (c) => refs(c) ?? { status: 204 };
  await store.updateProduct(product);
  const patch = calls.find((c) => c.method === "PATCH")!;
  assert.deepEqual((patch.body as Record<string, unknown>).size_prices, [
    { label: "100g", price_kes: 450, in_stock: true }, { label: "200g", price_kes: 800, in_stock: false }]);
  assert.equal((patch.body as Record<string, unknown>).price_max_kes, 800);
  const order = calls.filter((c) => c.url.includes("product_concerns")).map((c) => c.method);
  assert.deepEqual(order, ["POST", "DELETE"]);
});

test("if adding 'helps with' fails, the old ones stay", async () => {
  await logIn();
  answer = (c) => refs(c) ?? (c.url.includes("product_concerns") && c.method === "POST" ? { status: 500, json: {} } : { status: 204 });
  await assert.rejects(store.updateProduct(product));
  assert.ok(!calls.some((c) => c.url.includes("product_concerns") && c.method === "DELETE"));
});

test("remove: hidden instead only when orders point at it; other errors are shown", async () => {
  await logIn();
  answer = (c) => (c.method === "DELETE" ? { status: 409, json: { code: "23503", message: "orders" } } : { status: 204 });
  await store.removeProduct("p1");
  assert.ok(calls.some((c) => c.method === "PATCH" && (c.body as Record<string, unknown>).hidden_reason === "maker_hidden"));
  calls = [];
  answer = (c) => (c.method === "DELETE" ? { status: 500, json: { code: "XX000", message: "down" } } : { status: 204 });
  await assert.rejects(store.removeProduct("p1"), /down/);
  assert.ok(!calls.some((c) => c.method === "PATCH"), "not hidden by mistake");
});
