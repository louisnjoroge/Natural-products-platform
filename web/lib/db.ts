// Tiny Supabase client for server code: plain HTTPS calls to the database's web API.
// Uses only the PUBLIC (publishable) key; row-level security in the database decides what it may
// read. The key goes in the `apikey` header only (new Supabase keys must not be sent as a Bearer token).
import type { Availability, Maker, MakerLocation, Product, SizePrice } from "./types";
import { siteUrl } from "./text";
import { pricingFromColumns } from "./pricing";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function dbConfigured(): boolean {
  return Boolean(URL_ && KEY);
}

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: string }): Promise<T> {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method: init.method,
    body: init.body,
    headers: { apikey: KEY!, "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`database ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

/** GET from a table or view, e.g. dbSelect("catalog_products?select=*"). */
export const dbSelect = <T>(path: string) => call<T>(path, { method: "GET" });
/** Call a database function, e.g. dbRpc("sync_maker_products", {...}). */
export const dbRpc = <T>(fn: string, args: Record<string, unknown>) =>
  call<T>(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });

/** One row of the catalog_products view. */
export interface CatalogRow {
  id: string;
  maker_slug: string;
  category: string;
  name: string;
  description: string;
  how_to_use: string;
  ingredients: string;
  free_from: string[] | null;
  price_kes: number | string;
  price_max_kes: number | string | null;
  sizes: string[] | null;
  size_prices?: { label: string; price_kes: number | string; in_stock?: boolean }[] | null;
  image_url: string | null;
  photo_small?: string | null;
  photo_large?: string | null;
  source_url: string | null;
  availability: Availability;
  availability_confirmed_at: string;
  concerns: string[] | null;
  concerns_from_maker?: boolean | null;
}

export function rowToProduct(r: CatalogRow): Product {
  const pricing = pricingFromColumns(r);
  return {
    id: r.id,
    makerSlug: r.maker_slug,
    category: r.category,
    name: r.name,
    description: r.description ?? "",
    howToUse: r.how_to_use ?? "",
    ingredients: r.ingredients ?? "",
    freeFrom: r.free_from ?? [],
    priceKes: pricing.priceKes,
    priceMaxKes: pricing.priceMaxKes,
    sizes: pricing.sizes,
    sizePrices: pricing.sizePrices,
    imageUrl: r.image_url ?? undefined,
    photoSmall: r.photo_small ?? undefined,
    photoLarge: r.photo_large ?? undefined,
    sourceUrl: r.source_url ?? undefined,
    availability: r.availability,
    availabilityConfirmedAt: r.availability_confirmed_at,
    concerns: r.concerns ?? [],
    concernsFromMaker: r.concerns_from_maker !== false,
  };
}

/** One row of the catalog_makers view. */
export interface MakerRow {
  slug: string; business_name: string; tagline: string; area: string; lat: number; lng: number;
  whatsapp: string | null; instagram: string | null; website_url: string | null; brand_color: string | null;
  till_number: string | null; verified: boolean; plan: "listing" | "pro"; delivers_countrywide: boolean;
  synced_from: string | null; test_listing: boolean; data_origin: "sample" | "test" | "live";
  locations: (Omit<MakerLocation, "hours"> & { hours: string | null })[] | null;
}

export function rowToMaker(r: MakerRow): Maker {
  return {
    slug: r.slug, businessName: r.business_name, tagline: r.tagline, area: r.area, lat: r.lat, lng: r.lng,
    whatsapp: r.whatsapp ?? undefined, instagram: r.instagram ?? undefined, websiteUrl: siteUrl(r.website_url),
    brandColor: r.brand_color ?? "#1E5B3F" /* Asili green when the maker has no colour */, tillNumber: r.till_number ?? undefined, verified: r.verified, plan: r.plan,
    deliversCountrywide: r.delivers_countrywide, syncedFrom: r.synced_from ?? undefined, testListing: r.test_listing,
    dataOrigin: r.data_origin,
    locations: (r.locations ?? []).map((l) => ({ ...l, hours: l.hours ?? undefined })),
  };
}

/** Product read from a maker's website, in the shape the database's sync function expects. */
export interface SyncItem {
  externalId: string;
  name: string;
  category: string;
  description?: string;
  ingredients?: string;
  priceKes: number;
  priceMaxKes?: number;
  sizes?: string[];
  sizePrices?: SizePrice[];
  inStock: boolean;
  imageUrl?: string;
  url?: string;
  concerns: string[];
}
