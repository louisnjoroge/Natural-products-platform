// Makers' own websites: reading their products and keeping Asili up to date. Server only.
//
//  - With the database: due makers (never synced, or over an hour ago) are refreshed in the
//    background after the page is sent, and saved through the protected sync step.
//  - Without the database: their websites are read live and kept in memory for an hour.
//
// Website products become Asili products in ONE place (importers/to-asili.ts), for both paths.
import { after } from "next/server";
import { CONNECTED_MAKERS } from "./connected-makers";
import { dbRpc, dbSelect } from "./db";
import { importFromWebsite } from "./importers/fetch";
import { fromWebsite, websiteProduct } from "./importers/to-asili";
import type { Product } from "./types";
import { loadReferenceLists } from "./reference-lists";
import { schedulePhotoCopies } from "./photos";

const HOUR = 60 * 60 * 1000;
const RETRY_MS = 15 * 60 * 1000; // a site that failed is tried again at most every 15 minutes

// --- With the database ------------------------------------------------------------------------

const syncing = new Set<string>();
const lastAttempt = new Map<string, number>();
const listeners = new Set<() => void>();
/** Called after a maker's products were saved (the catalogue clears its cache). */
export function onSynced(fn: () => void) { listeners.add(fn); }

/** Read a maker's website and save the products to the database (needs the sync token). */
async function syncToDb(slug: string, site: string): Promise<boolean> {
  const token = process.env.ASILI_SYNC_TOKEN;
  if (!token || syncing.has(slug)) return false;
  if (Date.now() - (lastAttempt.get(slug) ?? 0) < RETRY_MS) return false;
  syncing.add(slug);
  lastAttempt.set(slug, Date.now());
  try {
    const { concerns } = await loadReferenceLists();
    const res = await importFromWebsite(site, { timeoutMs: 25_000, concerns }); // background: nobody is waiting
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
    await dbRpc<number>("sync_maker_products", { p_token: token, p_maker: slug, p_products: res.products.map(fromWebsite) });
    lastAttempt.delete(slug);
    listeners.forEach((fn) => fn());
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

/**
 * Makers never synced, or synced over an hour ago, are refreshed AFTER the page has been sent, so
 * buyers never wait for a maker's website (a new maker's products appear from the next visit).
 */
export async function refreshDueMakers(): Promise<void> {
  schedulePhotoCopies(); // small copies of makers' photos (photos.ts)
  const makers = await syncedMakers();
  const due = makers.filter((m) => !m.last_synced_at || Date.now() - Date.parse(m.last_synced_at) > HOUR);
  if (!due.length) return;
  try {
    after(async () => {
      await Promise.all(due.map((m) => syncToDb(m.slug, m.synced_from)));
      syncedMakersCache = null;
    });
  } catch {
    /* not inside a request (e.g. build): skip */
  }
}

// --- Without the database ---------------------------------------------------------------------

const memory = new Map<string, { at: number; products: Product[] }>();

async function readLive(slug: string, site: string): Promise<Product[]> {
  const hit = memory.get(slug);
  if (hit && Date.now() - hit.at < HOUR) return hit.products;
  try {
    const res = await importFromWebsite(site, { concerns: (await loadReferenceLists()).concerns });
    if (!res.ok || (!res.complete && hit)) return hit?.products ?? [];
    const now = new Date().toISOString();
    const products = res.products.map((p) => websiteProduct(slug, fromWebsite(p), now));
    memory.set(slug, { at: Date.now(), products });
    return products;
  } catch {
    return hit?.products ?? [];
  }
}

/** Products of the built-in connected makers, read live from their websites. */
export async function connectedMakersProducts(): Promise<Product[]> {
  const lists = await Promise.all(CONNECTED_MAKERS.filter((m) => m.syncedFrom).map((m) => readLive(m.slug, m.syncedFrom!)));
  return lists.flat();
}
