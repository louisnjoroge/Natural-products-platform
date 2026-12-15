// Audit fixes: the website reader must refuse internal addresses (however they're disguised) and
// must say when it only read part of a shop, so the sync never hides the rest.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { checkPublicUrl, downloadImage, fetchDeps, importFromWebsite, isPublicAddress } from "./fetch";

const realFetch = globalThis.fetch;
const realLookup = fetchDeps.lookup;
afterEach(() => {
  globalThis.fetch = realFetch;
  fetchDeps.lookup = realLookup;
});

test("disguised internal names and odd ports are refused", () => {
  assert.equal(checkPublicUrl("https://localhost."), null);
  assert.equal(checkPublicUrl("http://metadata.google.internal./"), null);
  assert.equal(checkPublicUrl("https://shop.example.com:8443"), null);
  assert.equal(checkPublicUrl("http://2130706433/"), null); // 127.0.0.1 written as a number
  assert.equal(checkPublicUrl("http://0x7f.1/"), null);
  assert.ok(checkPublicUrl("https://shop.example.com"));
});

test("only ordinary public addresses count as public", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.0.5", "169.254.169.254", "100.100.1.1",
    "0.0.0.0", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:169.254.169.254", "64:ff9b::a9fe:a9fe"]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ["41.90.64.10", "197.248.1.1", "2a00:1450:4001::1"]) assert.equal(isPublicAddress(ip), true, ip);
});

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}
const wooProduct = (id: number) => ({
  id, name: `Soap ${id}`, type: "simple", permalink: `https://shop.example.com/p/${id}`, is_in_stock: true,
  prices: { price: "50000", currency_minor_unit: 2 }, categories: [{ name: "Soap", slug: "soap" }], images: [], description: "",
});

test("a name that points at an internal address is not read, even after a redirect", async () => {
  const asked: string[] = [];
  fetchDeps.lookup = async (host) => [{ address: host === "evil.example.com" ? "169.254.169.254" : "41.90.64.10" }];
  globalThis.fetch = (async (u: URL | string) => {
    asked.push(String(u));
    return new Response(null, { status: 302, headers: { location: "https://evil.example.com/latest/meta-data" } });
  }) as typeof fetch;
  const r = await importFromWebsite("https://shop.example.com");
  assert.equal(r.ok, false);
  assert.ok(asked.every((u) => !u.includes("evil.example.com")), "must never request the internal address");
});

test("if a later page fails, the read is marked incomplete", async () => {
  fetchDeps.lookup = async () => [{ address: "41.90.64.10" }];
  globalThis.fetch = (async (u: URL | string) => {
    const page = Number(new URL(String(u)).searchParams.get("page"));
    if (page === 1) return jsonRes(Array.from({ length: 100 }, (_, i) => wooProduct(i + 1)));
    return new Response("busy", { status: 503 });
  }) as typeof fetch;
  const r = await importFromWebsite("https://shop.example.com");
  assert.ok(r.ok);
  assert.equal(r.ok && r.products.length, 100);
  assert.equal(r.ok && r.complete, false);
});

test("a shop read to the end is complete", async () => {
  fetchDeps.lookup = async () => [{ address: "41.90.64.10" }];
  globalThis.fetch = (async (u: URL | string) => {
    const page = Number(new URL(String(u)).searchParams.get("page"));
    if (page === 1) return jsonRes(Array.from({ length: 100 }, (_, i) => wooProduct(i + 1)));
    if (page === 2) return jsonRes([wooProduct(101)]);
    return jsonRes([]);
  }) as typeof fetch;
  const r = await importFromWebsite("https://shop.example.com");
  assert.ok(r.ok && r.complete && r.products.length === 101);
});

// Photo copies: photos are downloaded with the same guards, and only ordinary photo files.
test("photo download: follows a public redirect, refuses internal ones, SVG, non-photos and huge files", async () => {
  fetchDeps.lookup = async (host) => [{ address: host === "evil.example.com" ? "10.0.0.5" : "41.90.64.10" }];
  const asked: string[] = [];
  globalThis.fetch = (async (u: URL | string) => {
    const url = new URL(String(u));
    asked.push(url.href);
    const photo = (type: string, bytes = 10) => new Response(new Uint8Array(bytes), { headers: { "content-type": type } });
    switch (url.pathname) {
      case "/moved.jpg": return new Response(null, { status: 301, headers: { location: "/real.jpg" } });
      case "/real.jpg": return photo("image/jpeg");
      case "/sneaky.jpg": return new Response(null, { status: 302, headers: { location: "https://evil.example.com/x.jpg" } });
      case "/logo.svg": return photo("image/svg+xml");
      case "/page.jpg": return photo("text/html");
      case "/huge.jpg": return photo("image/jpeg", 2000);
      default: return new Response("no", { status: 404 });
    }
  }) as typeof fetch;
  assert.equal((await downloadImage("https://shop.example.com/moved.jpg"))?.byteLength, 10);
  assert.equal(await downloadImage("https://shop.example.com/sneaky.jpg"), null);
  assert.ok(asked.every((u) => !u.includes("evil.example.com")), "must never request the internal address");
  assert.equal(await downloadImage("https://shop.example.com/logo.svg"), null);
  assert.equal(await downloadImage("https://shop.example.com/page.jpg"), null);
  assert.equal(await downloadImage("https://shop.example.com/huge.jpg", { maxBytes: 1000 }), null);
  assert.equal(await downloadImage("http://localhost/real.jpg"), null);
});
