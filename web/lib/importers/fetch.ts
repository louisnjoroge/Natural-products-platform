// Safely reads a maker's public product list. Only public https/http websites on the normal port,
// never local or private network addresses (checked on the name AND on the address it points to,
// before every request and every redirect); small, time-limited reads.
import { lookup } from "node:dns/promises";
import type { Concern } from "../types";
import { toReviewItems, type ImportReviewItem } from "./core";
import { mapShopifyProducts } from "./shopify";
import { mapWooProducts, mapWooVariations } from "./woocommerce";

const MAX_BYTES = 6_000_000;
const TIMEOUT_MS = 12_000;
const MAX_PAGES = 20; // 2,000 products a shop; more than that and the read counts as incomplete

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, ""); // "localhost." = "localhost"
  if (!h) return true;
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (!h.includes(".") && !h.includes(":")) return true; // single-label names like "intranet"
  if (h.includes(":")) return true; // IPv6 literals: not needed for shops, so refuse
  // Any raw IPv4 address is refused: shops use domain names.
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return true;
  return false;
}

/** True only for ordinary public internet addresses (not private, local, link-local, shared, reserved). */
export function isPublicAddress(ip: string): boolean {
  const a = ip.toLowerCase();
  const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(a.replace(/^::ffff:/, ""));
  if (v4) {
    const [x, y] = [Number(v4[1]), Number(v4[2])];
    if (x === 0 || x === 10 || x === 127 || x >= 224) return false;
    if (x === 100 && y >= 64 && y <= 127) return false; // shared (carrier) space
    if (x === 169 && y === 254) return false; // link-local, incl. cloud metadata
    if (x === 172 && y >= 16 && y <= 31) return false;
    if (x === 192 && (y === 168 || (y === 0 && Number(v4[3]) === 0))) return false;
    if (x === 198 && (y === 18 || y === 19)) return false;
    return true;
  }
  if (!a.includes(":")) return false;
  if (a === "::" || a === "::1" || a.startsWith("::ffff:") || a.startsWith("64:ff9b:")) return false;
  if (/^f[cd]/.test(a) || /^fe[89ab]/.test(a) || a.startsWith("ff")) return false;
  return /^[23]/.test(a); // global unicast only
}

/** Swappable in tests only. */
export const fetchDeps = {
  lookup: (host: string): Promise<{ address: string }[]> => lookup(host, { all: true, verbatim: true }),
};

/** Every address the name points to must be public. */
async function resolvesToPublic(host: string): Promise<boolean> {
  try {
    const addrs = await fetchDeps.lookup(host.replace(/\.+$/, ""));
    return addrs.length > 0 && addrs.every((x) => isPublicAddress(x.address));
  } catch {
    return false;
  }
}

/** Returns the site's origin (https://host) if it's a public web address, else null. */
export function checkPublicUrl(input: string): URL | null {
  let raw = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (url.port) return null; // shops use the normal web ports
  if (isPrivateHost(url.hostname)) return null;
  return new URL(url.origin);
}

class ReadFailed extends Error {}

/** null = "nothing here" (not found, not JSON); throws ReadFailed when the site errored or timed out. */
async function getJson(url: URL, hops = 0, timeoutMs = TIMEOUT_MS): Promise<unknown | null> {
  if (hops > 3 || !checkPublicUrl(url.href)) return null;
  if (!(await resolvesToPublic(url.hostname))) return null;
  const res = await fetch(url, {
    redirect: "manual",
    headers: { accept: "application/json", "user-agent": "AsiliImporter/0.1 (+https://natural-products-platform.vercel.app/makers)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (!loc) return null;
    const next = new URL(loc, url);
    return checkPublicUrl(next.href) ? getJson(next, hops + 1, timeoutMs) : null;
  }
  if (res.status >= 500 || res.status === 429) throw new ReadFailed(`site answered ${res.status}`);
  if (!res.ok) return null;
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) return null;
  const text = await res.text();
  if (text.length > MAX_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Downloads one product photo with the same guards as above (public address only, every redirect
 * checked). Only ordinary photo types (no SVG, which can carry code), at most maxBytes. null = refused.
 */
export async function downloadImage(
  input: string, { timeoutMs = 15_000, maxBytes = 8_000_000 }: { timeoutMs?: number; maxBytes?: number } = {}, hops = 0,
): Promise<Uint8Array | null> {
  if (hops > 3 || !checkPublicUrl(input)) return null;
  const url = new URL(input);
  if (!(await resolvesToPublic(url.hostname))) return null;
  const res = await fetch(url, {
    redirect: "manual",
    headers: { accept: "image/*", "user-agent": "AsiliImporter/0.1 (+https://natural-products-platform.vercel.app/makers)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    return loc ? downloadImage(new URL(loc, url).href, { timeoutMs, maxBytes }, hops + 1) : null;
  }
  const type = (res.headers.get("content-type") ?? "").toLowerCase();
  if (!res.ok || !/^image\/(jpeg|jpg|png|webp|gif|avif)\b/.test(type)) return null;
  if (Number(res.headers.get("content-length") ?? 0) > maxBytes || !res.body) return null;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); return null; }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.byteLength; }
  return out;
}

export type ImportResult =
  | {
      ok: true; platform: "woocommerce" | "shopify"; site: string; products: ImportReviewItem[];
      /** false when some pages couldn't be read (or the shop is bigger than we read): never hide products on a partial read */
      complete: boolean;
    }
  | { ok: false; reason: "bad_url" | "unsupported" | "unreachable"; detail?: string };

/**
 * Reads pages until a short, empty or missing page. If page 1 errors, that error is thrown; if a
 * later page errors (site down, timed out) or there are more pages than we read, the read is marked
 * incomplete, so the caller never hides products it simply didn't get to.
 */
async function readPages(
  make: (page: number) => URL, perPage: number, timeoutMs: number, keep: (data: unknown[]) => boolean,
  unwrap: (raw: unknown) => unknown = (raw) => raw,
) {
  const all: unknown[] = [];
  const seen = new Set<string>();
  for (let page = 1; page <= MAX_PAGES; page++) {
    let data: unknown;
    try {
      data = unwrap(await getJson(make(page), 0, timeoutMs));
    } catch (e) {
      if (page === 1) throw e;
      return { all, complete: false };
    }
    if (!Array.isArray(data) || data.length === 0) return { all, complete: true }; // no more pages
    if (page === 1 && !keep(data)) return { all, complete: true };
    const ids = data.map((d) => String((d as { id?: unknown })?.id ?? ""));
    if (page > 1 && ids.every((id) => id && seen.has(id))) return { all, complete: true }; // site ignores paging
    ids.forEach((id) => id && seen.add(id));
    all.push(...data);
    if (data.length < perPage) return { all, complete: true };
  }
  return { all, complete: false }; // bigger than we read
}

/** timeoutMs: per request. Background syncs can afford to wait longer than a maker watching the screen. */
export async function importFromWebsite(
  input: string,
  { timeoutMs = TIMEOUT_MS, concerns }: { timeoutMs?: number; concerns?: Concern[] } = {},
): Promise<ImportResult> {
  const origin = checkPublicUrl(input);
  if (!origin) return { ok: false, reason: "bad_url" };
  try {
    // 1. WooCommerce (if that part of the site errors, still try the other shop type)
    let wooError: unknown = null;
    const woo = await readPages((p) => new URL(`/wp-json/wc/store/v1/products?per_page=100&page=${p}`, origin), 100, timeoutMs,
      (d) => mapWooProducts(d).length > 0).catch((e) => { wooError = e; return { all: [] as unknown[], complete: false }; });
    if (woo.all.length) {
      // Products in several sizes: read each size's own price.
      let variations: { all: unknown[]; complete: boolean } = { all: [], complete: true };
      if (woo.all.some((p) => (p as { type?: string })?.type === "variable")) {
        variations = await readPages((p) => new URL(`/wp-json/wc/store/v1/products?type=variation&per_page=100&page=${p}`, origin), 100, timeoutMs, () => true)
          .catch(() => ({ all: [], complete: false }));
      }
      const products = mapWooProducts(woo.all, mapWooVariations(variations.all));
      return { ok: true, platform: "woocommerce", site: origin.host, products: toReviewItems(products, concerns), complete: woo.complete && variations.complete };
    }

    // 2. Shopify (the list comes wrapped: { products: [...] })
    const shop = await readPages((p) => new URL(`/products.json?limit=250&page=${p}`, origin), 250, timeoutMs,
      (d) => mapShopifyProducts({ products: d }, origin.origin).length > 0,
      (raw) => (raw as { products?: unknown })?.products ?? null);
    if (shop.all.length) {
      const products = mapShopifyProducts({ products: shop.all }, origin.origin);
      return { ok: true, platform: "shopify", site: origin.host, products: toReviewItems(products, concerns), complete: shop.complete };
    }

    if (wooError) throw wooError;
    return { ok: false, reason: "unsupported" };
  } catch (e) {
    return { ok: false, reason: "unreachable", detail: (e as Error).message?.slice(0, 200) };
  }
}
