// Server-side product catalogue. Nothing in this file runs in the browser.
//
// With the database connected (normal case): products are read from Supabase, so pages load at
// once. Makers synced from their own websites are refreshed IN THE BACKGROUND, at most once an
// hour, after the page has been sent; buyers never wait for a maker's website.
// Without the database (local tests, or if it can't be reached): the built-in sample products plus
// a live read of the makers' websites, as before.
import { after } from "next/server";
import { CONNECTED_MAKERS } from "./connected-makers";
import { getMakers, isShownCategory } from "./data";
import { dbConfigured, dbRpc, dbSelect, rowToMaker, rowToProduct, type CatalogRow, type MakerRow, type SyncItem } from "./db";
import { importFromWebsite } from "./importers/fetch";
import { CIRCLES, CONCERNS, PRODUCTS } from "./sample-data";
import { circleCover, effectiveAvailability, searchProducts } from "./search";
import type { Area, Maker, Product } from "./types";
import { nairobiDayIndex, pickFeatured } from "./featured";
import { featuredConcernOrder, getWeather } from "./weather";

const HOUR = 60 * 60 * 1000;
const DB_CACHE_MS = 60 * 1000; // a page view re-reads the database at most once a minute per server

// ---------------------------------------------------------------------------------------------
// Database path

let dbCache: { at: number; products: Product[] } | null = null;
const syncing = new Set<string>();
const lastAttempt = new Map<string, number>(); // failed reads are retried at most every 15 minutes
const RETRY_MS = 15 * 60 * 1000;

async function loadFromDb(): Promise<Product[]> {
  if (dbCache && Date.now() - dbCache.at < DB_CACHE_MS) return dbCache.products;
  const rows = await dbSelect<CatalogRow[]>("catalog_products?select=*");
  const products = rows.map(rowToProduct);
  dbCache = { at: Date.now(), products };
  return products;
}

/** Read a maker's website and save the products to the database (needs the sync token). */
async function syncToDb(slug: string, site: string): Promise<boolean> {
  const token = process.env.ASILI_SYNC_TOKEN;
  if (!token || syncing.has(slug)) return false;
  if (Date.now() - (lastAttempt.get(slug) ?? 0) < RETRY_MS) return false;
  syncing.add(slug);
  lastAttempt.set(slug, Date.now());
  try {
    const res = await importFromWebsite(site, { timeoutMs: 25_000 }); // background: nobody is waiting
    if (!res.ok || res.products.length === 0) {
      // Never wipe a maker because their site was down; keep what we have and try later.
      console.error(`website sync skipped for ${slug}: ${res.ok ? "no products found" : `${res.reason} ${res.detail ?? ""}`}`);
      return false;
    }
    if (!res.complete) {
      // Part of the site didn't answer (or it has more than we read). Saving now would hide the
      // products we didn't get to, so keep what we have and try again later.
      console.error(`website sync skipped for ${slug}: only part of the site could be read (${res.products.length} products)`);
      return false;
    }
    const items: SyncItem[] = res.products.map((p) => ({
      externalId: p.externalId, name: p.name, category: p.category, description: p.description,
      ingredients: p.ingredients, priceKes: p.priceKes, priceMaxKes: p.priceMaxKes, sizes: p.sizes,
      sizePrices: p.sizePrices, inStock: p.inStock, imageUrl: p.imageUrl, url: p.url, concerns: p.concerns,
    }));
    await dbRpc<number>("sync_maker_products", { p_token: token, p_maker: slug, p_products: items });
    dbCache = null;
    lastAttempt.delete(slug);
    return true;
  } catch (e) {
    console.error(`website sync failed for ${slug}:`, (e as Error).message);
    return false;
  } finally {
    syncing.delete(slug);
  }
}

interface SyncedMakerRow { slug: string; synced_from: string; last_synced_at: string | null }
let syncedMakersCache: { at: number; rows: SyncedMakerRow[] } | null = null;

async function syncedMakers(): Promise<SyncedMakerRow[]> {
  if (syncedMakersCache && Date.now() - syncedMakersCache.at < 5 * 60 * 1000) return syncedMakersCache.rows;
  const rows = await dbSelect<SyncedMakerRow[]>("makers?select=slug,synced_from,last_synced_at&synced_from=not.is.null");
  syncedMakersCache = { at: Date.now(), rows };
  return rows;
}

async function getAllProductsFromDb(): Promise<Product[]> {
  const [products, makers] = await Promise.all([loadFromDb(), syncedMakers()]);
  // Never synced yet, or older than an hour: refresh AFTER the page has been sent, so buyers never
  // wait for a maker's website (a new maker's products appear from the next visit).
  const due = makers.filter((m) => !m.last_synced_at || Date.now() - Date.parse(m.last_synced_at) > HOUR);
  if (due.length) {
    try {
      after(async () => {
        await Promise.all(due.map((m) => syncToDb(m.slug, m.synced_from)));
        syncedMakersCache = null;
      });
    } catch {
      /* not inside a request (e.g. build): skip */
    }
  }
  return products;
}

// ---------------------------------------------------------------------------------------------
// Fallback path (no database): sample products + live website reads, cached for an hour.

const legacyCache = new Map<string, { at: number; products: Product[] }>();

async function legacySync(slug: string, site: string): Promise<Product[]> {
  const hit = legacyCache.get(slug);
  if (hit && Date.now() - hit.at < HOUR) return hit.products;
  try {
    const res = await importFromWebsite(site);
    if (!res.ok || (!res.complete && hit)) return hit?.products ?? [];
    const now = new Date().toISOString();
    const products: Product[] = res.products.map((p) => ({
      id: `${slug}-${p.externalId}`, makerSlug: slug, category: p.category, name: p.name,
      description: p.description, howToUse: "", ingredients: p.ingredients ?? "", freeFrom: [],
      priceKes: p.priceKes, priceMaxKes: p.priceMaxKes, sizes: p.sizes, sizePrices: p.sizePrices, imageUrl: p.imageUrl, sourceUrl: p.url,
      availability: p.inStock ? "available" : "out", availabilityConfirmedAt: now, concerns: p.concerns, concernsFromMaker: false,
    }));
    legacyCache.set(slug, { at: Date.now(), products });
    return products;
  } catch {
    return hit?.products ?? [];
  }
}

async function getAllProductsWithoutDb(): Promise<Product[]> {
  const synced = await Promise.all(CONNECTED_MAKERS.filter((m) => m.syncedFrom).map((m) => legacySync(m.slug, m.syncedFrom!)));
  return [...PRODUCTS, ...synced.flat()];
}

// ---------------------------------------------------------------------------------------------
// Makers: from the database (so makers who sign up appear to buyers), else built-in data.

let makersCache: { at: number; makers: Maker[] } | null = null;

export async function getAllMakers(): Promise<Maker[]> {
  if (dbConfigured()) {
    try {
      if (makersCache && Date.now() - makersCache.at < DB_CACHE_MS) return makersCache.makers;
      const rows = await dbSelect<MakerRow[]>("catalog_makers?select=*");
      const makers = rows.map(rowToMaker);
      makersCache = { at: Date.now(), makers };
      return makers;
    } catch (e) {
      console.error("database unavailable for makers, using built-in data:", (e as Error).message);
    }
  }
  return getMakers();
}

export async function getMakerBySlug(slug: string): Promise<Maker | undefined> {
  return (await getAllMakers()).find((m) => m.slug === slug);
}

export async function getAllProducts(): Promise<Product[]> {
  if (dbConfigured()) {
    try {
      return await getAllProductsFromDb();
    } catch (e) {
      console.error("database unavailable, using built-in data:", (e as Error).message);
    }
  }
  return getAllProductsWithoutDb();
}

/** Everything listed, minus categories not shown to buyers yet. All buyer pages use this. */
async function getShownProducts(): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => isShownCategory(p.category));
}

const live = (p: Product): Product => ({ ...p, availability: effectiveAvailability(p) });

export async function getProduct(id: string) {
  const p = (await getShownProducts()).find((x) => x.id === id);
  return p && live(p);
}
export async function getMakerProducts(slug: string) {
  return (await getShownProducts()).filter((p) => p.makerSlug === slug).map(live);
}
export async function getCategoryProducts(category: string) {
  return (await getShownProducts()).filter((p) => p.category === category).map(live);
}
export async function search(q: string, area: Area) {
  return searchProducts(q, await getShownProducts(), await getAllMakers(), CONCERNS, { lat: area.lat, lng: area.lng });
}
export async function searchInMaker(q: string, makerSlug: string, area: Area) {
  const products = (await getShownProducts()).filter((p) => p.makerSlug === makerSlug);
  return searchProducts(q, products, await getAllMakers(), CONCERNS, { lat: area.lat, lng: area.lng, radiusKm: 100_000 });
}
export async function getCircleCover(product: Product, area: Area) {
  return circleCover(product, await getShownProducts(), await getAllMakers(), CIRCLES, area);
}

/** Featured problem for the buyer's town: weather-led concern, one pick per maker, fair daily turns. */
export async function getFeatured(area: Area) {
  const [products, weather] = await Promise.all([getShownProducts(), getWeather(area.lat, area.lng)]);
  const now = new Date();
  return pickFeatured({
    order: featuredConcernOrder(weather, area.name, now),
    concerns: CONCERNS,
    products,
    makers: await getAllMakers(),
    area,
    dayIndex: nairobiDayIndex(now),
  });
}
