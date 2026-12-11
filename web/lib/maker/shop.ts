// A maker's shop, products and pickup points in the database, saved as the logged-in maker
// (row-level security in the database decides what they may change).
import type { DemoProduct, DemoShop } from "../demo-store";
import { pricingFromColumns, pricingToColumns } from "../pricing";
import { siteUrl } from "../text";
import type { Availability, MakerLocation } from "../types";
import { accessToken, currentUserId, forgetLogin, onLoginChange } from "./auth";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function rest<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: KEY!,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw Object.assign(new Error(String(j.message ?? `Couldn't save (${res.status}).`)), { code: String(j.code ?? res.status) });
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

let refCache: { areas: Map<string, number>; categories: Map<string, number>; concerns: Map<string, number> } | null = null;
async function refs() {
  if (refCache) return refCache;
  const [areas, categories, concerns] = await Promise.all([
    rest<{ id: number; name: string }[]>("areas?select=id,name"),
    rest<{ id: number; slug: string }[]>("categories?select=id,slug"),
    rest<{ id: number; slug: string }[]>("concerns?select=id,slug"),
  ]);
  refCache = {
    areas: new Map(areas.map((a) => [a.name, a.id])),
    categories: new Map(categories.map((c) => [c.slug, c.id])),
    concerns: new Map(concerns.map((c) => [c.slug, c.id])),
  };
  return refCache;
}

interface ShopRow {
  id: string; slug: string; business_name: string; tagline: string | null; whatsapp: string | null; makes: string[];
  website_url: string | null; delivers_countrywide: boolean; terms_accepted_at: string; created_at: string;
  areas: { name: string };
  maker_locations: { kind: "pickup" | "shop"; name: string; address: string | null; lat: number; lng: number; hours: string | null; areas: { name: string } | null }[];
}

let myShopId: string | null = null;
onLoginChange(() => { myShopId = null; });

function shopFromRow(r: ShopRow): DemoShop {
  myShopId = r.id;
  return {
    slug: r.slug, businessName: r.business_name, tagline: r.tagline ?? "", area: r.areas.name, whatsapp: r.whatsapp ?? "",
    makes: r.makes ?? [], website: r.website_url ?? undefined, deliversCountrywide: r.delivers_countrywide,
    termsAcceptedAt: r.terms_accepted_at, createdAt: r.created_at,
    locations: r.maker_locations.map((l) => ({
      kind: l.kind, name: l.name, address: l.address ?? "", area: l.areas?.name ?? r.areas.name, lat: l.lat, lng: l.lng,
      hours: l.hours ?? undefined,
    })),
  };
}

interface ProductRow {
  id: string; public_id: string; name: string; price_kes: number | string; price_max_kes: number | string | null; sizes: string[];
  size_prices: { label: string; price_kes: number | string; in_stock?: boolean }[] | null;
  description: string | null; ingredients: string | null; free_from: string[]; availability: Availability;
  availability_confirmed_at: string; source: "manual" | "website" | "instagram" | "helper"; source_url: string | null; image_url: string | null;
  hidden_reason?: string | null;
  categories: { slug: string } | null; product_concerns: { concerns: { slug: string } }[];
}

function productFromRow(r: ProductRow): DemoProduct {
  return {
    id: r.id, name: r.name, category: r.categories?.slug ?? "", ...pricingFromColumns(r),
    description: r.description ?? "", ingredients: r.ingredients ?? "", freeFrom: r.free_from ?? [],
    concerns: r.product_concerns.map((c) => c.concerns.slug), availability: r.availability,
    availabilityConfirmedAt: r.availability_confirmed_at, source: r.source === "website" ? "website" : "manual",
    awaitingApproval: r.hidden_reason === "awaiting_approval" || undefined,
    sourceUrl: r.source_url ?? undefined, imageUrl: r.image_url ?? undefined,
  };
}

async function shopId(): Promise<string> {
  if (myShopId) return myShopId;
  const s = await dbShop.getShop();
  if (!s || !myShopId) throw new Error("Create your shop first.");
  return myShopId;
}

export const dbShop = {
  /** Step 1: ask for a code. Test numbers get no message (their code is fixed). */
  /** Step 2: check the code; the account (and its shop) is the same on every phone. */
  /** Which "Continue with…" buttons are switched on in Supabase. */
  /** Where to send the maker to log in with Google/Facebook. */
  /** Back from Google/Facebook (login or connecting): keep the session on this phone. */
  /** The ways this account can log in (phone, Google, Facebook). */
  /** Connect Google/Facebook to this account, so either way opens the same shop. */
  /** Add a phone login to an account made with Google/Facebook: step 1, ask for a code. */
  /** Step 2: confirm the code; the phone then works as a login for the same shop. */
  /** Log out: ends the login on Asili's side too, and forgets the keys on this phone. */
  async getShop(): Promise<DemoShop | null> {
    const userId = currentUserId();
    if (!userId) return null;
    const rows = await rest<ShopRow[]>(
      `makers?owner_id=eq.${userId}&select=id,slug,business_name,tagline,whatsapp,makes,website_url,delivers_countrywide,terms_accepted_at,created_at,areas(name),maker_locations(kind,name,address,lat,lng,hours,areas(name))`,
    );
    return rows[0] ? shopFromRow(rows[0]) : null;
  },
  async createShop(s: Omit<DemoShop, "slug" | "createdAt">): Promise<DemoShop> {
    const r = await refs();
    const areaId = r.areas.get(s.area);
    if (!areaId) throw new Error("Choose an area from the list.");
    const rows = await rest<{ id: string }[]>("makers", {
      method: "POST", prefer: "return=representation",
      body: {
        business_name: s.businessName, tagline: s.tagline || null, area_id: areaId, approx_lat: 0, approx_lng: 0,
        whatsapp: s.whatsapp, makes: s.makes, website_url: siteUrl(s.website) ?? null, delivers_countrywide: s.deliversCountrywide,
        terms_accepted_at: s.termsAcceptedAt,
      },
    });
    myShopId = rows[0].id;
    return (await dbShop.getShop())!;
  },
  async saveLocations(locations: MakerLocation[]) {
    // New list first, then remove the old ones: if anything fails, the maker's pickup points are never lost.
    const id = await shopId();
    const r = await refs();
    let keep: string[] = [];
    if (locations.length) {
      const rows = await rest<{ id: string }[]>("maker_locations?select=id", {
        method: "POST", prefer: "return=representation",
        body: locations.map((l) => ({
          maker_id: id, kind: l.kind, name: l.name, address: l.address || null, area_id: r.areas.get(l.area) ?? null,
          lat: l.lat, lng: l.lng, hours: l.hours ?? null,
        })),
      });
      keep = rows.map((x) => x.id);
    }
    await rest(`maker_locations?maker_id=eq.${id}${keep.length ? `&id=not.in.(${keep.join(",")})` : ""}`, { method: "DELETE" });
  },
  async getProducts(): Promise<DemoProduct[]> {
    const id = await shopId().catch(() => null);
    if (!id) return [];
    const rows = await rest<ProductRow[]>(
      `products?maker_id=eq.${id}&select=id,public_id,name,price_kes,price_max_kes,sizes,size_prices,description,ingredients,free_from,availability,availability_confirmed_at,source,source_url,image_url,hidden_reason,categories(slug),product_concerns(concerns(slug))&order=created_at`,
    );
    return rows.map(productFromRow);
  },
  async addProducts(ps: DemoProduct[]) {
    if (!ps.length) return;
    const id = await shopId();
    const r = await refs();
    const rows = await rest<{ id: string }[]>("products", {
      method: "POST", prefer: "return=representation",
      body: ps.map((p) => ({
        maker_id: id, category_id: r.categories.get(p.category) ?? null, name: p.name, description: p.description || null,
        ingredients: p.ingredients || null, free_from: p.freeFrom, ...pricingToColumns(p),
        image_url: p.imageUrl ?? null, source_url: p.sourceUrl ?? null, availability: p.availability,
        is_published: true,
      })),
    });
    const tags = rows.flatMap((row, i) =>
      ps[i].concerns.map((slug) => r.concerns.get(slug)).filter((c): c is number => c != null).map((concern_id) => ({ product_id: row.id, concern_id })),
    );
    if (tags.length) await rest("product_concerns", { method: "POST", body: tags });
  },
  async addProduct(p: DemoProduct) {
    await dbShop.addProducts([p]);
  },
  /** Save changes to one of my products (its concerns are rewritten to match). */
  async updateProduct(p: DemoProduct) {
    const r = await refs();
    await rest(`products?id=eq.${p.id}`, {
      method: "PATCH",
      body: {
        category_id: r.categories.get(p.category) ?? null, name: p.name, description: p.description || null,
        ingredients: p.ingredients || null, free_from: p.freeFrom, ...pricingToColumns(p),
        availability: p.availability, availability_confirmed_at: new Date().toISOString(),
        concerns_by_maker: true, // from now on the "helps with" is the maker's, and the sync leaves it alone
      },
    });
    // Add the chosen concerns first, then remove the ones taken off: a failure never leaves it with none.
    const ids = [...new Set(p.concerns.map((slug) => r.concerns.get(slug)).filter((c): c is number => c != null))];
    if (ids.length) {
      await rest("product_concerns?on_conflict=product_id,concern_id", {
        method: "POST", prefer: "resolution=ignore-duplicates",
        body: ids.map((concern_id) => ({ product_id: p.id, concern_id })),
      });
    }
    await rest(`product_concerns?product_id=eq.${p.id}${ids.length ? `&concern_id=not.in.(${ids.join(",")})` : ""}`, { method: "DELETE" });
  },
  /** Remove one of my products. If orders point at it, it's hidden instead (records are kept). */
  async removeProduct(productId: string) {
    try {
      await rest(`products?id=eq.${productId}`, { method: "DELETE" });
    } catch (e) {
      if ((e as { code?: string }).code !== "23503") throw e; // only "orders point at it" means hide instead
      await rest(`products?id=eq.${productId}`, { method: "PATCH", body: { is_published: false, hidden_reason: "maker_hidden" } });
    }
  },
  /** A product read from my website: OK to show it to buyers. */
  async approveProduct(productId: string) {
    await rest(`products?id=eq.${productId}`, { method: "PATCH", body: { is_published: true, hidden_reason: null } });
  },
  async setAvailability(productId: string, availability: Availability) {
    await rest(`products?id=eq.${productId}`, { method: "PATCH", body: { availability, availability_confirmed_at: new Date().toISOString() } });
  },
  async confirmAll() {
    const id = await shopId();
    await rest(`products?maker_id=eq.${id}`, { method: "PATCH", body: { availability_confirmed_at: new Date().toISOString() } });
  },
  /** Delete my test shop (and its products and pickup points), then sign out. */
  async reset() {
    const id = await shopId().catch(() => null);
    if (id) await rest(`makers?id=eq.${id}`, { method: "DELETE" });
    forgetLogin();
  },
  /** Deletes this maker's account: shop, products, pickup points and every way of logging in. */
  async deleteAccount() {
    await rest("rpc/delete_my_account", { method: "POST", body: {} });
    forgetLogin();
  },
};
