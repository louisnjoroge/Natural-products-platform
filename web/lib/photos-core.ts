// Photo copies (docs/photo-tool-plan.md): the steps, with the outside world passed in so they can be
// tested. The real wiring is in photos.ts. Server only.
//
// Pages used to load every photo at full size from the maker's own website. Asili now makes two
// copies of each photo once: a small one for lists and a large one for the product page. They're
// kept in the hosting's photo storage; pages fall back to the maker's original until a copy exists.
//
// Runs in the background after a page has been sent, at most every few minutes per server:
//  1. ask the database for up to 20 photos that need copies (needs the sync token),
//  2. download each one safely, resize it, drop hidden data (location etc.), store both copies,
//  3. once a day, delete copies no product uses any more (deleted products, departed makers).
import { createHash } from "node:crypto";

export const SMALL_WIDTH = 320;
export const LARGE_WIDTH = 900;
const BATCH = 20;
const AT_ONCE = 4;
const KEEP_NEW_MS = 60 * 60 * 1000; // never clean up a copy made in the last hour (it may not be saved yet)

export interface StoredPhoto { url: string; uploadedAt: Date }

export interface PhotoDeps {
  rpc: <T>(fn: string, args: Record<string, unknown>) => Promise<T>;
  download: (url: string) => Promise<Uint8Array | null>;
  /** Resized copy, no wider than `width`, without hidden data; throws if it isn't a readable photo. */
  resize: (photo: Uint8Array, width: number) => Promise<Uint8Array>;
  /** Saves a copy under `name` and returns its public address. */
  store: (name: string, data: Uint8Array) => Promise<string>;
  list: () => Promise<StoredPhoto[]>;
  remove: (urls: string[]) => Promise<void>;
  now?: () => number;
}

/** Same product + same photo = same name; a new photo gets a new name. */
export function photoName(productId: string, source: string, size: "s" | "l"): string {
  const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
  return `photos/${productId}-${hash}-${size}.webp`;
}

/** Makes copies for up to BATCH photos. Returns how many were saved and how many failed. */
export async function copyPhotos(deps: PhotoDeps, token: string): Promise<{ saved: number; failed: number }> {
  const queue = await deps.rpc<{ product_id: string; image_url: string }[]>("photo_queue", { p_token: token, p_limit: BATCH });
  let saved = 0;
  let failed = 0;
  const work = [...queue];
  async function worker() {
    for (let item = work.shift(); item; item = work.shift()) {
      const { product_id: id, image_url: source } = item;
      try {
        const photo = await deps.download(source);
        if (!photo) throw new Error("not a photo, too big or not reachable");
        const [small, large] = await Promise.all([deps.resize(photo, SMALL_WIDTH), deps.resize(photo, LARGE_WIDTH)]);
        const smallUrl = await deps.store(photoName(id, source, "s"), small);
        const largeUrl = await deps.store(photoName(id, source, "l"), large);
        await deps.rpc("photo_saved", { p_token: token, p_product: id, p_source: source, p_small: smallUrl, p_large: largeUrl });
        saved++;
      } catch (e) {
        failed++;
        console.error(`photo copy failed for ${id}: ${(e as Error).message?.slice(0, 120)}`);
        await deps.rpc("photo_failed", { p_token: token, p_product: id, p_source: source }).catch(() => {});
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return { saved, failed };
}

/** Once a day: deletes stored copies that no product uses. Returns how many were deleted. */
export async function cleanUpPhotos(deps: PhotoDeps, token: string): Promise<number> {
  const inUse = await deps.rpc<string[] | null>("photo_cleanup_claim", { p_token: token });
  if (!inUse) return 0; // already done today
  const keep = new Set(inUse);
  const now = (deps.now ?? Date.now)();
  const unused = (await deps.list())
    .filter((p) => !keep.has(p.url) && now - p.uploadedAt.getTime() > KEEP_NEW_MS)
    .map((p) => p.url);
  for (let i = 0; i < unused.length; i += 100) await deps.remove(unused.slice(i, i + 100));
  return unused.length;
}

