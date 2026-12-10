// Safely reads a maker's public product list. Only public https/http websites,
// never local or private network addresses; small, time-limited reads.
import { toReviewItems, type ImportReviewItem } from "./core";
import { mapShopifyProducts } from "./shopify";
import { mapWooProducts, mapWooVariations } from "./woocommerce";

const MAX_BYTES = 6_000_000;
const TIMEOUT_MS = 12_000;
const MAX_PAGES = 5;

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (!h.includes(".") && !h.includes(":")) return true; // single-label names like "intranet"
  if (h.includes(":")) return true; // IPv6 literals: not needed for shops, so refuse
  // Any raw IPv4 address is refused: shops use domain names.
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return true;
  return false;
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
  if (isPrivateHost(url.hostname)) return null;
  return new URL(url.origin);
}

async function getJson(url: URL, hops = 0, timeoutMs = TIMEOUT_MS): Promise<unknown | null> {
  if (hops > 3 || !checkPublicUrl(url.href)) return null;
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

export type ImportResult =
  | { ok: true; platform: "woocommerce" | "shopify"; site: string; products: ImportReviewItem[] }
  | { ok: false; reason: "bad_url" | "unsupported" | "unreachable"; detail?: string };

/** timeoutMs: per request. Background syncs can afford to wait longer than a maker watching the screen. */
export async function importFromWebsite(input: string, { timeoutMs = TIMEOUT_MS }: { timeoutMs?: number } = {}): Promise<ImportResult> {
  const origin = checkPublicUrl(input);
  if (!origin) return { ok: false, reason: "bad_url" };
  try {
    // 1. WooCommerce
    const wooRaw: unknown[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = await getJson(new URL(`/wp-json/wc/store/v1/products?per_page=100&page=${page}`, origin), 0, timeoutMs);
      if (!Array.isArray(data) || !mapWooProducts(data).length) break;
      wooRaw.push(...data);
      if (data.length < 100) break;
    }
    if (wooRaw.length) {
      // Products in several sizes: read each size's own price (one extra read per 100 sizes).
      const variationsRaw: unknown[] = [];
      if (wooRaw.some((p) => (p as { type?: string })?.type === "variable")) {
        for (let page = 1; page <= MAX_PAGES; page++) {
          const data = await getJson(new URL(`/wp-json/wc/store/v1/products?type=variation&per_page=100&page=${page}`, origin), 0, timeoutMs)
            .catch(() => null); // sizes are a bonus: never fail the whole import over them
          if (!Array.isArray(data) || !data.length) break;
          variationsRaw.push(...data);
          if (data.length < 100) break;
        }
      }
      const woo = mapWooProducts(wooRaw, mapWooVariations(variationsRaw));
      return { ok: true, platform: "woocommerce", site: origin.host, products: toReviewItems(woo) };
    }

    // 2. Shopify
    const shop = mapShopifyProducts(await getJson(new URL("/products.json?limit=250", origin), 0, timeoutMs), origin.origin);
    if (shop.length) return { ok: true, platform: "shopify", site: origin.host, products: toReviewItems(shop) };

    return { ok: false, reason: "unsupported" };
  } catch (e) {
    return { ok: false, reason: "unreachable", detail: (e as Error).message?.slice(0, 200) };
  }
}
