// Photo copies: the steps, with a pretend database, photo store and resizer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanUpPhotos, copyPhotos, LARGE_WIDTH, photoName, SMALL_WIDTH, type PhotoDeps } from "./photos-core";

function fakeDeps(over: Partial<PhotoDeps> = {}) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const stored = new Map<string, Uint8Array>();
  const deps: PhotoDeps = {
    rpc: async <T>(fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      if (fn === "photo_queue") return [
        { product_id: "p1", image_url: "https://shop.example.com/a.jpg" },
        { product_id: "p2", image_url: "https://shop.example.com/broken.jpg" },
      ] as T;
      return true as T;
    },
    download: async (url) => (url.includes("broken") ? null : new Uint8Array([1, 2, 3])),
    resize: async (_photo, width) => new Uint8Array([width % 256]),
    store: async (name, data) => { stored.set(name, data); return `https://abc.public.blob.vercel-storage.com/${name}`; },
    list: async () => [],
    remove: async () => {},
    ...over,
  };
  return { deps, calls, stored };
}

test("each photo gets a small and a large copy, saved against the photo it was made from", async () => {
  const { deps, calls, stored } = fakeDeps();
  const res = await copyPhotos(deps, "tok");
  assert.deepEqual(res, { saved: 1, failed: 1 });
  assert.deepEqual([...stored.keys()].sort(), [photoName("p1", "https://shop.example.com/a.jpg", "l"), photoName("p1", "https://shop.example.com/a.jpg", "s")].sort());
  assert.equal(stored.get(photoName("p1", "https://shop.example.com/a.jpg", "s"))![0], SMALL_WIDTH % 256);
  assert.equal(stored.get(photoName("p1", "https://shop.example.com/a.jpg", "l"))![0], LARGE_WIDTH % 256);
  const saved = calls.find((c) => c.fn === "photo_saved")!;
  assert.equal(saved.args.p_source, "https://shop.example.com/a.jpg");
  assert.match(String(saved.args.p_small), /-s\.webp$/);
  // The photo that couldn't be downloaded is reported, and the original stays in use.
  assert.deepEqual(calls.find((c) => c.fn === "photo_failed")!.args, { p_token: "tok", p_product: "p2", p_source: "https://shop.example.com/broken.jpg" });
});

test("a photo the resizer can't read counts as failed, and nothing is stored for it", async () => {
  const { deps, stored, calls } = fakeDeps({ resize: async () => { throw new Error("Input buffer contains unsupported image format"); } });
  assert.deepEqual(await copyPhotos(deps, "tok"), { saved: 0, failed: 2 });
  assert.equal(stored.size, 0);
  assert.equal(calls.filter((c) => c.fn === "photo_saved").length, 0);
});

test("a new photo gets a new name; names hold nothing but the product and a fingerprint", () => {
  const a = photoName("p1", "https://x.example.com/a.jpg", "s");
  assert.notEqual(a, photoName("p1", "https://x.example.com/b.jpg", "s"));
  assert.match(a, /^photos\/p1-[0-9a-f]{12}-s\.webp$/);
});

test("clean-up deletes only copies no product uses, never ones made in the last hour", async () => {
  const now = Date.parse("2026-12-15T12:00:00Z");
  const old = new Date(now - 2 * 60 * 60 * 1000);
  const removed: string[] = [];
  const { deps } = fakeDeps({
    rpc: async <T>() => ["https://s/photos/keep.webp"] as T,
    list: async () => [
      { url: "https://s/photos/keep.webp", uploadedAt: old },
      { url: "https://s/photos/gone.webp", uploadedAt: old },
      { url: "https://s/photos/just-made.webp", uploadedAt: new Date(now - 60_000) },
    ],
    remove: async (urls) => { removed.push(...urls); },
    now: () => now,
  });
  assert.equal(await cleanUpPhotos(deps, "tok"), 1);
  assert.deepEqual(removed, ["https://s/photos/gone.webp"]);
});

test("clean-up does nothing when it already ran today", async () => {
  let listed = false;
  const { deps } = fakeDeps({ rpc: async <T>() => null as T, list: async () => { listed = true; return []; } });
  assert.equal(await cleanUpPhotos(deps, "tok"), 0);
  assert.equal(listed, false);
});
