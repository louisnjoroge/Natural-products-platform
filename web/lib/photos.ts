// Photo copies: the real wiring (resizing library + the hosting's photo storage). Server only.
// The steps themselves are in photos-core.ts; see docs/photo-tool-plan.md.
import { after } from "next/server";
import { dbConfigured, dbRpc } from "./db";
import { downloadImage } from "./importers/fetch";
import { resizePhoto } from "./photo-resize";
import { cleanUpPhotos, copyPhotos, type PhotoDeps, type StoredPhoto } from "./photos-core";

const EVERY_MS = 3 * 60 * 1000;

/** Saves one copy in the photo storage and returns its public address. */
export async function storePhoto(name: string, data: Uint8Array): Promise<string> {
  const blob = await import("@vercel/blob");
  return (await blob.put(name, Buffer.from(data), {
    access: "public", contentType: "image/webp", addRandomSuffix: false, allowOverwrite: true,
    cacheControlMaxAge: 60 * 60 * 24 * 365,
  })).url;
}

async function realDeps(): Promise<PhotoDeps> {
  const blob = await import("@vercel/blob");
  return {
    rpc: dbRpc,
    download: (url) => downloadImage(url),
    resize: resizePhoto,
    store: storePhoto,
    list: async () => {
      const all: StoredPhoto[] = [];
      let cursor: string | undefined;
      do {
        const page = await blob.list({ prefix: "photos/", cursor, limit: 1000 });
        all.push(...page.blobs.map((b) => ({ url: b.url, uploadedAt: new Date(b.uploadedAt) })));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return all;
    },
    remove: (urls) => blob.del(urls),
  };
}

let running = false;
let lastRun = 0;

/** Called on page views: schedules a photo run after the page is sent, at most every few minutes. */
export function schedulePhotoCopies(): void {
  const token = process.env.ASILI_SYNC_TOKEN;
  if (!token || !process.env.BLOB_READ_WRITE_TOKEN || !dbConfigured()) return;
  if (running || Date.now() - lastRun < EVERY_MS) return;
  lastRun = Date.now();
  try {
    after(async () => {
      running = true;
      try {
        const deps = await realDeps();
        await copyPhotos(deps, token);
        await cleanUpPhotos(deps, token);
      } catch (e) {
        console.error("photo run failed:", (e as Error).message?.slice(0, 200));
      } finally {
        running = false;
      }
    });
  } catch {
    /* not inside a request (e.g. build): skip */
  }
}
