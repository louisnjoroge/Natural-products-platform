// Areas, categories and concerns: one loader for buyer pages (server) and maker pages (phone).
// From the database when it's connected, so a new area, category or concern is one change in one
// place; the built-in lists otherwise (and while the database list is loading on the phone).
import { dbConfigured, dbSelect } from "./db";
import { AREAS, CATEGORIES, CONCERNS } from "./sample-data";
import type { Area, Category, Concern } from "./types";

export interface ReferenceLists { areas: Area[]; categories: Category[]; concerns: Concern[] }
export const BUILT_IN_LISTS: ReferenceLists = { areas: AREAS, categories: CATEGORIES, concerns: CONCERNS };

const CACHE_MS = 10 * 60 * 1000;
let cache: { at: number; lists: ReferenceLists } | null = null;
let loading: Promise<ReferenceLists> | null = null;

async function fromDatabase(): Promise<ReferenceLists> {
  const [areas, cats, cons] = await Promise.all([
    dbSelect<{ name: string; city: string; lat: number; lng: number }[]>("areas?select=name,city,lat,lng&order=id"),
    dbSelect<{ slug: string; name: string; shown: boolean }[]>("categories?select=slug,name,shown&order=id"),
    dbSelect<{ slug: string; name: string; synonyms: string[] | null; see_doctor_note: boolean }[]>(
      "concerns?select=slug,name,synonyms,see_doctor_note&order=id"),
  ]);
  return {
    // An empty list from the database (it never should be) falls back to the built-in one.
    areas: areas.length ? areas.map((a) => ({ name: a.name, city: a.city, lat: Number(a.lat), lng: Number(a.lng) })) : AREAS,
    categories: cats.length ? cats.map((c) => ({ slug: c.slug, name: c.name, shown: c.shown })) : CATEGORIES,
    concerns: cons.length
      ? cons.map((c) => ({ slug: c.slug, name: c.name, synonyms: c.synonyms ?? [], seeDoctorNote: c.see_doctor_note }))
      : CONCERNS,
  };
}

export async function loadReferenceLists(): Promise<ReferenceLists> {
  if (!dbConfigured()) return BUILT_IN_LISTS;
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.lists;
  loading ??= fromDatabase()
    .then((lists) => { cache = { at: Date.now(), lists }; return lists; })
    .catch((e) => {
      console.error("database unavailable for areas/categories/concerns, using built-in lists:", (e as Error).message);
      return BUILT_IN_LISTS;
    })
    .finally(() => { loading = null; });
  return loading;
}
