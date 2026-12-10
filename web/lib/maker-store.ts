"use client";
// Where a maker's shop, products and pickup points are saved.
//
// With the database connected (normal): saved in Supabase under the maker's own account, so buyers
// see them. Makers log in with their phone number and a 6-digit code (Supabase phone login). While
// testing, only the test numbers listed in Supabase can log in, each with a fixed code (no message
// is sent); later the same login sends the code by WhatsApp, with SMS as backup.
// Without the database (local development): saved only in this browser, like the old demo mode.
//
// The database enforces the rules (one shop per maker, only your own data, protected fields), so
// nothing here can give a maker more than their own shop.
import { demo, type DemoProduct, type DemoSession, type DemoShop } from "./demo-store";
import { DEMO_CODE } from "./rules";
import type { Availability, MakerLocation } from "./types";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const storeMode: "db" | "local" = URL_ && KEY ? "db" : "local";

export type { DemoProduct as MakerProduct, DemoSession as MakerSession, DemoShop as MakerShop };

// ---------------------------------------------------------------------------------------------
// Account (kept on this phone)

interface AuthRecord {
  phone: string;
  since: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // ms
  signedOut?: boolean;
}
const AUTH_KEY = "asili.auth";

function readAuth(): AuthRecord | null {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthRecord) : null;
  } catch {
    return null;
  }
}
function writeAuth(a: AuthRecord | null) {
  try {
    if (a) window.localStorage.setItem(AUTH_KEY, JSON.stringify(a));
    else window.localStorage.removeItem(AUTH_KEY);
  } catch {
    /* storage blocked */
  }
}

/** Plain-language messages for the login errors makers can actually hit. */
export function friendlyAuthError(msg: string, status = 0): string {
  if (/still being tested|invited test numbers/i.test(msg)) return "Asili is still being tested, so only invited test numbers can log in for now.";
  if (/expired|invalid|token has|otp/i.test(msg) && status !== 429) return "That code doesn't match or has expired. Check it and try again.";
  if (status === 429 || /rate|seconds|too many/i.test(msg)) return "Please wait a minute before asking for another code.";
  if (/phone.*(disabled|not enabled)|unsupported phone provider|sms provider/i.test(msg)) return "Phone login isn't switched on yet. Please try again shortly.";
  return `Couldn't log in (${msg}).`;
}

interface TokenResponse { access_token: string; refresh_token: string; expires_in: number; user: { id: string } }

async function authCall(path: string, body: unknown): Promise<TokenResponse> {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY!, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = String(json.msg ?? json.message ?? json.error_description ?? res.status);
    throw new Error(friendlyAuthError(msg, res.status));
  }
  return json as TokenResponse;
}

function recordFrom(t: TokenResponse, phone: string, since: string): AuthRecord {
  return {
    phone, since, userId: t.user.id, accessToken: t.access_token, refreshToken: t.refresh_token,
    expiresAt: Date.now() + (t.expires_in - 60) * 1000,
  };
}

async function accessToken(): Promise<string> {
  const a = readAuth();
  if (!a || a.signedOut) throw new Error("Please log in again.");
  if (Date.now() < a.expiresAt) return a.accessToken;
  const t = await authCall("token?grant_type=refresh_token", { refresh_token: a.refreshToken });
  const next = { ...recordFrom(t, a.phone, a.since) };
  writeAuth(next);
  return next.accessToken;
}

// ---------------------------------------------------------------------------------------------
// Database calls as the signed-in maker (row-level security applies)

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
    throw new Error(String(j.message ?? `Couldn't save (${res.status}).`));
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
  description: string | null; ingredients: string | null; free_from: string[]; availability: Availability;
  availability_confirmed_at: string; source: "manual" | "website" | "instagram" | "helper"; source_url: string | null; image_url: string | null;
  categories: { slug: string } | null; product_concerns: { concerns: { slug: string } }[];
}

function productFromRow(r: ProductRow): DemoProduct {
  return {
    id: r.id, name: r.name, category: r.categories?.slug ?? "", priceKes: Number(r.price_kes),
    priceMaxKes: r.price_max_kes == null ? undefined : Number(r.price_max_kes), sizes: r.sizes?.length ? r.sizes : undefined,
    description: r.description ?? "", ingredients: r.ingredients ?? "", freeFrom: r.free_from ?? [],
    concerns: r.product_concerns.map((c) => c.concerns.slug), availability: r.availability,
    availabilityConfirmedAt: r.availability_confirmed_at, source: r.source === "website" ? "website" : "manual",
    sourceUrl: r.source_url ?? undefined, imageUrl: r.image_url ?? undefined,
  };
}

async function shopId(): Promise<string> {
  if (myShopId) return myShopId;
  const s = await dbStore.getShop();
  if (!s || !myShopId) throw new Error("Create your shop first.");
  return myShopId;
}

const dbStore = {
  async getSession(): Promise<DemoSession | null> {
    const a = readAuth();
    return a && !a.signedOut ? { phone: a.phone, since: a.since } : null;
  },
  /** Step 1: ask for a code. Test numbers get no message (their code is fixed). */
  async sendCode(phone: string) {
    const res = await fetch(`${URL_}/auth/v1/otp`, {
      method: "POST",
      headers: { apikey: KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ phone, create_user: true }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(friendlyAuthError(String(j.msg ?? j.message ?? j.error_description ?? res.status), res.status));
    }
  },
  /** Step 2: check the code; the account (and its shop) is the same on every phone. */
  async verifyCode(phone: string, code: string) {
    const t = await authCall("verify", { type: "sms", phone, token: code });
    const prev = readAuth();
    writeAuth(recordFrom(t, phone, prev?.userId === t.user.id ? prev.since : new Date().toISOString()));
    myShopId = null;
  },
  async signOut() {
    const a = readAuth();
    if (a) writeAuth({ ...a, signedOut: true });
    myShopId = null;
  },
  async getShop(): Promise<DemoShop | null> {
    const a = readAuth();
    if (!a || a.signedOut) return null;
    const rows = await rest<ShopRow[]>(
      `makers?owner_id=eq.${a.userId}&select=id,slug,business_name,tagline,whatsapp,makes,website_url,delivers_countrywide,terms_accepted_at,created_at,areas(name),maker_locations(kind,name,address,lat,lng,hours,areas(name))`,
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
        whatsapp: s.whatsapp, makes: s.makes, website_url: s.website ?? null, delivers_countrywide: s.deliversCountrywide,
        terms_accepted_at: s.termsAcceptedAt,
      },
    });
    myShopId = rows[0].id;
    return (await dbStore.getShop())!;
  },
  async saveLocations(locations: MakerLocation[]) {
    const id = await shopId();
    const r = await refs();
    await rest(`maker_locations?maker_id=eq.${id}`, { method: "DELETE" });
    if (locations.length) {
      await rest("maker_locations", {
        method: "POST",
        body: locations.map((l) => ({
          maker_id: id, kind: l.kind, name: l.name, address: l.address || null, area_id: r.areas.get(l.area) ?? null,
          lat: l.lat, lng: l.lng, hours: l.hours ?? null,
        })),
      });
    }
  },
  async getProducts(): Promise<DemoProduct[]> {
    const id = await shopId().catch(() => null);
    if (!id) return [];
    const rows = await rest<ProductRow[]>(
      `products?maker_id=eq.${id}&select=id,public_id,name,price_kes,price_max_kes,sizes,description,ingredients,free_from,availability,availability_confirmed_at,source,source_url,image_url,categories(slug),product_concerns(concerns(slug))&order=created_at`,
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
        ingredients: p.ingredients || null, free_from: p.freeFrom, price_kes: p.priceKes, price_max_kes: p.priceMaxKes ?? null,
        sizes: p.sizes ?? [], image_url: p.imageUrl ?? null, source_url: p.sourceUrl ?? null, availability: p.availability,
        is_published: true,
      })),
    });
    const tags = rows.flatMap((row, i) =>
      ps[i].concerns.map((slug) => r.concerns.get(slug)).filter((c): c is number => c != null).map((concern_id) => ({ product_id: row.id, concern_id })),
    );
    if (tags.length) await rest("product_concerns", { method: "POST", body: tags });
  },
  async addProduct(p: DemoProduct) {
    await dbStore.addProducts([p]);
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
    writeAuth(null);
    myShopId = null;
  },
};

// Local mode: the old browser-only demo, behind the same async interface.
const localStore = {
  getSession: async () => demo.getSession(),
  sendCode: async (_phone: string) => {},
  verifyCode: async (phone: string, code: string) => {
    if (code.trim() !== DEMO_CODE) throw new Error("That code doesn't match. Check it and try again.");
    demo.signIn(phone);
  },
  signOut: async () => demo.signOut(),
  getShop: async () => demo.getShop(),
  createShop: async (s: Omit<DemoShop, "slug" | "createdAt">, slug = s.businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-")) => {
    const shop = { ...s, slug, createdAt: new Date().toISOString() };
    demo.saveShop(shop);
    return shop;
  },
  saveLocations: async (locations: MakerLocation[]) => {
    const shop = demo.getShop();
    if (shop) demo.saveShop({ ...shop, locations });
  },
  getProducts: async () => demo.getProducts(),
  addProducts: async (ps: DemoProduct[]) => demo.addProducts(ps),
  addProduct: async (p: DemoProduct) => demo.addProduct(p),
  setAvailability: async (id: string, a: Availability) => demo.setAvailability(id, a),
  confirmAll: async () => demo.confirmAll(),
  reset: async () => demo.reset(),
};

export const store: typeof dbStore = storeMode === "db" ? dbStore : (localStore as unknown as typeof dbStore);
