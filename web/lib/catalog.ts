// Server-side catalogue for buyer pages: products, makers, categories and concerns, search and
// featured picks. Nothing in this file runs in the browser.
//
// With the database connected (normal case): everything is read from Supabase, so pages load at
// once. Without it (local tests, or if it can't be reached): the built-in sample data.
import { getMakers } from "./data";
import { dbConfigured, dbSelect, rowToMaker, rowToProduct, type CatalogRow, type MakerRow } from "./db";
import { CATEGORIES, CIRCLES, CONCERNS, PRODUCTS } from "./sample-data";
import { circleCover, effectiveAvailability, searchProducts } from "./search";
import type { Area, Category, Concern, Maker, Product } from "./types";
import { nairobiDayIndex, pickFeatured } from "./featured";
import { featuredConcernOrder, getWeather } from "./weather";
import { connectedMakersProducts, onSynced, refreshDueMakers } from "./website-sync";

const DB_CACHE_MS = 60 * 1000; // a page view re-reads the database at most once a minute per server

// ---------------------------------------------------------------------------------------------
// Products: the database's buyer view, or (without a database) sample products plus the
// connected makers' websites. Keeping makers' websites up to date lives in website-sync.ts.

let dbCache: { at: number; products: Product[] } | null = null;
onSynced(() => { dbCache = null; });

async function loadFromDb(): Promise<Product[]> {
  if (dbCache && Date.now() - dbCache.at < DB_CACHE_MS) return dbCache.products;
  const rows = await dbSelect<CatalogRow[]>("catalog_products?select=*");
  dbCache = { at: Date.now(), products: rows.map(rowToProduct) };
  return dbCache.products;
}

async function getAllProductsFromDb(): Promise<Product[]> {
  // Due website refreshes are booked to run after the page is sent; buyers never wait for them.
  const [products] = await Promise.all([loadFromDb(), refreshDueMakers()]);
  return products;
}

async function getAllProductsWithoutDb(): Promise<Product[]> {
  return [...PRODUCTS, ...(await connectedMakersProducts())];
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

// ---------------------------------------------------------------------------------------------
// Reference lists (categories, concerns): from the database when connected, so switching a
// category on, or adding a concern, is one change in one place. Built-in lists otherwise.

let refCache: { at: number; categories: Category[]; concerns: Concern[] } | null = null;
const REF_CACHE_MS = 10 * 60 * 1000;

export async function getReferenceLists(): Promise<{ categories: Category[]; concerns: Concern[] }> {
  if (refCache && Date.now() - refCache.at < REF_CACHE_MS) return refCache;
  if (dbConfigured()) {
    try {
      const [cats, cons] = await Promise.all([
        dbSelect<{ slug: string; name: string; shown: boolean }[]>("categories?select=slug,name,shown&order=id"),
        dbSelect<{ slug: string; name: string; synonyms: string[] | null; see_doctor_note: boolean }[]>(
          "concerns?select=slug,name,synonyms,see_doctor_note&order=id"),
      ]);
      if (cats.length && cons.length) {
        refCache = {
          at: Date.now(),
          categories: cats.map((c) => ({ slug: c.slug, name: c.name, shown: c.shown })),
          concerns: cons.map((c) => ({ slug: c.slug, name: c.name, synonyms: c.synonyms ?? [], seeDoctorNote: c.see_doctor_note })),
        };
        return refCache;
      }
    } catch (e) {
      console.error("database unavailable for categories/concerns, using built-in lists:", (e as Error).message);
    }
  }
  return { categories: CATEGORIES, concerns: CONCERNS };
}
export async function getLiveConcerns(): Promise<Concern[]> {
  return (await getReferenceLists()).concerns;
}
export async function getLiveShownCategories(): Promise<Category[]> {
  return (await getReferenceLists()).categories.filter((c) => c.shown !== false);
}

/** Everything listed, minus categories not shown to buyers yet. All buyer pages use this. */
async function getShownProducts(): Promise<Product[]> {
  const shown = new Set((await getLiveShownCategories()).map((c) => c.slug));
  return (await getAllProducts()).filter((p) => shown.has(p.category));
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
  return searchProducts(q, await getShownProducts(), await getAllMakers(), await getLiveConcerns(), { lat: area.lat, lng: area.lng });
}
export async function searchInMaker(q: string, makerSlug: string, area: Area) {
  const products = (await getShownProducts()).filter((p) => p.makerSlug === makerSlug);
  return searchProducts(q, products, await getAllMakers(), await getLiveConcerns(), { lat: area.lat, lng: area.lng, radiusKm: 100_000 });
}
/**
 * Circle cover. Real Circles (invites, "accepts cover" / "offers cover") aren't public yet, so the
 * only Circle used here is the built-in example, and only between active sample makers: a real
 * maker is never shown as covering for, or covered by, anyone they didn't agree to.
 */
export async function getCircleCover(product: Product, area: Area) {
  const makers = (await getAllMakers()).filter((m) => m.dataOrigin === "sample");
  return circleCover(product, await getShownProducts(), makers, CIRCLES, area);
}

/** Featured problem for the buyer's town: weather-led concern, one pick per maker, fair daily turns. */
export async function getFeatured(area: Area) {
  const [products, weather] = await Promise.all([getShownProducts(), getWeather(area.lat, area.lng)]);
  const now = new Date();
  return pickFeatured({
    order: featuredConcernOrder(weather, area.name, now),
    concerns: await getLiveConcerns(),
    products,
    makers: await getAllMakers(),
    area,
    dayIndex: nairobiDayIndex(now),
  });
}
