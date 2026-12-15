// Photo upload from the phone: who may upload, what is accepted, what comes back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleUpload, MAX_UPLOAD_BYTES, type UploadDeps } from "./photo-upload";

const ID = "0b9f1c2e-1111-4222-8333-944455556666";

function setup(over: Partial<UploadDeps> = {}) {
  const stored: string[] = [];
  let claimed = 0;
  const deps: UploadDeps = {
    userFromLogin: async (auth) => (auth === "Bearer good.token" ? "user-1" : null),
    claim: async () => { claimed++; return true; },
    resize: async (_p, width) => new Uint8Array([width % 256]),
    store: async (name) => { stored.push(name); return `https://abc.public.blob.vercel-storage.com/${name}`; },
    newId: () => ID,
    ...over,
  };
  const req = (o: Partial<{ authorization: string; contentType: string; contentLength: number; bytes: number }> = {}) => ({
    authorization: o.authorization ?? "Bearer good.token",
    contentType: o.contentType ?? "image/jpeg",
    contentLength: o.contentLength ?? 1000,
    read: async () => new Uint8Array(o.bytes ?? 1000),
  });
  return { deps, req, stored, claims: () => claimed };
}

test("a logged-in maker's photo comes back as a small and a large copy; nothing else is stored", async () => {
  const { deps, req, stored } = setup();
  const r = await handleUpload(deps, req());
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, {
    ok: true,
    small: `https://abc.public.blob.vercel-storage.com/photos/up-${ID}-s.webp`,
    large: `https://abc.public.blob.vercel-storage.com/photos/up-${ID}-l.webp`,
  });
  assert.deepEqual(stored, [`photos/up-${ID}-s.webp`, `photos/up-${ID}-l.webp`]); // the original is not kept
});

test("no login, a bad login, or a login the login service rejects: refused before anything is read", async () => {
  for (const authorization of ["", "Bearer bad token", "Bearer expired.token"]) {
    const { deps, req, stored, claims } = setup();
    const r = await handleUpload(deps, req({ authorization }));
    assert.equal(r.status, 401);
    assert.equal(claims(), 0);
    assert.equal(stored.length, 0);
  }
});

test("only photo files: no SVG, web pages or other files", async () => {
  for (const contentType of ["image/svg+xml", "text/html", "application/pdf", ""]) {
    const { deps, req } = setup();
    assert.equal((await handleUpload(deps, req({ contentType }))).status, 415);
  }
});

test("too big is refused, whether it says so up front or not", async () => {
  const { deps, req } = setup();
  assert.equal((await handleUpload(deps, req({ contentLength: MAX_UPLOAD_BYTES + 1 }))).status, 413);
  assert.equal((await handleUpload(deps, req({ contentLength: 0, bytes: MAX_UPLOAD_BYTES + 1 }))).status, 413);
});

test("no shop or over today's limit: refused, nothing stored", async () => {
  const { deps, req, stored } = setup({ claim: async () => false });
  const r = await handleUpload(deps, req());
  assert.equal(r.status, 429);
  assert.equal(stored.length, 0);
});

test("a file the resizer can't read gets a plain message, and nothing is stored", async () => {
  const { deps, req, stored } = setup({ resize: async () => { throw new Error("Input buffer contains unsupported image format"); } });
  const r = await handleUpload(deps, req());
  assert.equal(r.status, 422);
  assert.ok(!r.body.ok && !/buffer|format/i.test(r.body.message), "no technical wording for the maker");
  assert.equal(stored.length, 0);
});
