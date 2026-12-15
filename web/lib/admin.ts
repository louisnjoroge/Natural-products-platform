// What the admin pages read and do. Every change goes through one database function that checks the
// caller is an admin and writes the admin log (supabase/migrations/…_admin_dashboard.sql); this file
// only calls them. Nothing here works for anyone else, whatever the page shows.
import { rest, rpc } from "./maker/rest";

export type MakerStatus = "unclaimed" | "pending" | "active" | "paused" | "suspended";
export type Origin = "sample" | "test" | "live";

export interface AdminMaker {
  id: string; slug: string; business_name: string; status: MakerStatus; status_note: string | null;
  data_origin: Origin; verified_at: string | null; synced_from: string | null; last_synced_at: string | null;
  delivers_countrywide: boolean; auto_publish_website: boolean; whatsapp: string | null; website_url: string | null;
  created_at: string; area_id: number; approx_lat: number; approx_lng: number; owner_id: string | null;
  areas: { name: string } | null; products: { count: number }[];
}

export interface AdminProduct {
  id: string; public_id: string | null; name: string; price_kes: number | string; is_published: boolean;
  hidden_reason: string | null; admin_note: string | null; category_by_admin: boolean; image_url: string | null;
  description: string | null; source: string;
  categories: { slug: string; name: string } | null; makers: { slug: string; business_name: string; status: MakerStatus } | null;
}

export interface Recommendation {
  id: string; maker_name: string; where_found: string; handle_or_link: string | null; makes: string[];
  status: "new" | "invited" | "joined" | "declined"; joined_maker_id: string | null; created_at: string;
}

export interface Report {
  id: string; reason: string; status: "open" | "reviewing" | "actioned" | "dismissed"; admin_note: string | null; created_at: string;
  products: { name: string; public_id: string | null } | null; makers: { business_name: string; slug: string } | null;
}

export interface LogLine {
  id: number; at: string; action: string; target: string | null; reason: string | null;
  before: Record<string, unknown> | null; after: Record<string, unknown> | null; maker_id: string | null; product_id: string | null;
}

const MAKER_FIELDS =
  "id,slug,business_name,status,status_note,data_origin,verified_at,synced_from,last_synced_at,delivers_countrywide," +
  "auto_publish_website,whatsapp,website_url,created_at,area_id,approx_lat,approx_lng,owner_id,areas(name),products(count)";
const PRODUCT_FIELDS =
  "id,public_id,name,price_kes,is_published,hidden_reason,admin_note,category_by_admin,image_url,description,source," +
  "categories(slug,name),makers(slug,business_name,status)";

/** PostgREST "contains" filter value, with characters that would change the filter removed. */
export function like(text: string): string {
  return encodeURIComponent(`*${text.replace(/[*,()"\\]/g, " ").trim()}*`);
}

/** A website that hasn't been read for more than a day counts as a sync problem. */
export function syncProblem(m: Pick<AdminMaker, "synced_from" | "last_synced_at" | "status">, now = Date.now()): boolean {
  if (!m.synced_from || m.status !== "active") return false;
  if (!m.last_synced_at) return true;
  return now - new Date(m.last_synced_at).getTime() > 24 * 3600 * 1000;
}

export const admin = {
  amI: () => rpc<boolean>("is_admin"),

  // Makers
  makers: () => rest<AdminMaker[]>(`makers?select=${MAKER_FIELDS}&order=created_at.desc`),
  maker: async (id: string) => (await rest<AdminMaker[]>(`makers?id=eq.${encodeURIComponent(id)}&select=${MAKER_FIELDS}`))[0] ?? null,
  makerLocations: (id: string) =>
    rest<{ id: string; kind: string; name: string; address: string | null; hours: string | null }[]>(
      `maker_locations?maker_id=eq.${encodeURIComponent(id)}&select=id,kind,name,address,hours`),
  areas: () => rest<{ id: number; name: string; city: string; lat: number; lng: number }[]>("areas?select=id,name,city,lat,lng&order=name"),
  categories: () => rest<{ slug: string; name: string; shown: boolean }[]>("categories?select=slug,name,shown&order=name"),
  setStatus: (id: string, status: "active" | "suspended", reason?: string) =>
    rpc<void>("admin_set_maker_status", { p_maker: id, p_status: status, p_reason: reason ?? null }),
  updateMaker: (id: string, changes: Partial<Pick<AdminMaker, "data_origin" | "area_id" | "approx_lat" | "approx_lng" | "delivers_countrywide" | "auto_publish_website">>, reason?: string) =>
    rpc<void>("admin_update_maker", { p_maker: id, p_changes: changes, p_reason: reason ?? null }),
  verify: (id: string, verified: boolean, checks: { phone_confirmed: boolean; business_seen: boolean }) =>
    rpc<void>("admin_verify_maker", { p_maker: id, p_verified: verified, p_checklist: checks }),
  resync: (id: string) => rpc<void>("admin_resync_maker", { p_maker: id }),

  // Products
  products: (f: { text?: string; maker?: string; category?: string; show?: "all" | "shown" | "hidden" | "admin_hidden" } = {}) => {
    const q = [`select=${PRODUCT_FIELDS}`, "order=name", "limit=200"];
    if (f.text?.trim()) q.push(`name=ilike.${like(f.text)}`);
    if (f.maker) q.push(`maker_id=eq.${encodeURIComponent(f.maker)}`);
    if (f.category) q.push(`categories.slug=eq.${encodeURIComponent(f.category)}`, "categories=not.is.null");
    if (f.show === "shown") q.push("is_published=is.true");
    if (f.show === "hidden") q.push("is_published=is.false");
    if (f.show === "admin_hidden") q.push("hidden_reason=eq.admin_hidden");
    return rest<AdminProduct[]>(`products?${q.join("&")}`);
  },
  hideProduct: (id: string, reason: string) => rpc<void>("admin_set_product_hidden", { p_product: id, p_hidden: true, p_reason: reason }),
  showProduct: (id: string) => rpc<void>("admin_set_product_hidden", { p_product: id, p_hidden: false }),
  moveProduct: (id: string, category: string, reason?: string) =>
    rpc<void>("admin_set_product_category", { p_product: id, p_category: category, p_reason: reason ?? null }),

  // Queues
  recommendations: () => rest<Recommendation[]>("recommendations?select=*&order=created_at.desc&limit=200"),
  setRecommendation: (id: string, status: Recommendation["status"], makerSlug?: string) =>
    rpc<void>("admin_set_recommendation", { p_id: id, p_status: status, p_maker_slug: makerSlug ?? null }),
  reports: () => rest<Report[]>("reports?select=id,reason,status,admin_note,created_at,products(name,public_id),makers(business_name,slug)&order=created_at.desc&limit=200"),
  setReport: (id: string, status: Report["status"], note?: string) =>
    rpc<void>("admin_set_report", { p_id: id, p_status: status, p_note: note ?? null }),

  // Settings (buyer pages pick changes up within about 10 minutes)
  concerns: () => rest<{ slug: string; name: string; synonyms: string[] | null; see_doctor_note: boolean }[]>(
    "concerns?select=slug,name,synonyms,see_doctor_note&order=name"),
  flags: () => rest<{ key: string; enabled: boolean; note: string | null }[]>("feature_flags?select=key,enabled,note&order=key"),
  setShelfShown: (slug: string, shown: boolean) => rpc<void>("admin_set_category_shown", { p_slug: slug, p_shown: shown }),
  saveConcern: (slug: string | null, name: string, words: string[], seeDoctor: boolean) =>
    rpc<string>("admin_save_concern", { p_slug: slug, p_name: name, p_words: words, p_see_doctor: seeDoctor }),
  saveArea: (id: number | null, name: string, city: string, lat: number, lng: number) =>
    rpc<number>("admin_save_area", { p_id: id, p_name: name, p_city: city, p_lat: lat, p_lng: lng }),

  // Reports (counts only; words and concerns under 5 searches are never returned)
  reportProducts: () => rest<import("./reports").ReportProduct[]>(
    "products?select=maker_id,is_published,hidden_reason,image_url,categories(slug,name,shown)&limit=20000"),
  searchTotals: (days: number) => rpc<{ day: string; searches: number; found_nothing: number }[]>("admin_search_totals", { p_days: days }),
  topSearches: (days: number, kind: "search" | "search_empty") =>
    rpc<{ word: string; searches: number }[]>("admin_top_searches", { p_days: days, p_kind: kind }),
  concernSearches: (days: number) => rpc<{ concern: string; searches: number }[]>("admin_concern_searches", { p_days: days }),
  makerCounts: (days: number) => rpc<{ maker_slug: string; order_taps: number; page_visits: number }[]>("admin_maker_counts", { p_days: days }),

  // Log
  log: (makerId?: string) =>
    rest<LogLine[]>(`admin_log?select=id,at,action,target,reason,before,after,maker_id,product_id&order=at.desc&limit=200${makerId ? `&maker_id=eq.${encodeURIComponent(makerId)}` : ""}`),
};

/** Plain words for the people reading the dashboard. */
export const STATUS_LABEL: Record<MakerStatus, string> = {
  unclaimed: "Not claimed", pending: "Waiting for approval", active: "Live", paused: "Paused", suspended: "Locked",
};
export const ORIGIN_LABEL: Record<Origin, string> = { sample: "Sample (made up)", test: "Test listing", live: "Live" };
export const HIDDEN_LABEL: Record<string, string> = {
  awaiting_approval: "Waiting for the maker's OK", not_on_site: "No longer on their website",
  maker_hidden: "Hidden by the maker", admin_hidden: "Hidden by Asili",
};

export function shortDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
}

/** "dry scalp, mba,  kichwa kuwasha" → ["dry scalp", "mba", "kichwa kuwasha"]. One word or phrase per comma or line. */
export function splitWords(text: string): string[] {
  return text.split(/[,\n]/).map((w) => w.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean);
}
