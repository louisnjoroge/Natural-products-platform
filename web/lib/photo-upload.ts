// Photo upload from a maker's phone (docs/photo-upload-plan.md): the steps, with the outside world
// passed in so they can be tested. The real wiring is in app/api/photo/route.ts. Server only.
//
// The phone has already shrunk the photo. Here: only a logged-in maker with a shop, at most 60 a day,
// photo files only, at most 5 MB. Then the same small and large copies as for website photos (hidden
// data removed); the original is not kept. Returns the copies' addresses; the product is saved with
// the large one, and the database fills in the small one.
import { LARGE_WIDTH, SMALL_WIDTH } from "./photos-core";

export const MAX_UPLOAD_BYTES = 5_000_000;
const TYPES = /^image\/(jpeg|png|webp)$/;

export interface UploadDeps {
  /** The logged-in person's id from their login, or null. */
  userFromLogin: (authorization: string) => Promise<string | null>;
  /** True if this person has a shop and is under today's limit (counts this photo). */
  claim: (userId: string) => Promise<boolean>;
  resize: (photo: Uint8Array, width: number) => Promise<Uint8Array>;
  store: (name: string, data: Uint8Array) => Promise<string>;
  newId: () => string;
}

export type UploadResult =
  | { status: 200; body: { ok: true; small: string; large: string } }
  | { status: 400 | 401 | 403 | 413 | 415 | 422 | 429; body: { ok: false; reason: string; message: string } };

const fail = (status: Exclude<UploadResult["status"], 200>, reason: string, message: string): UploadResult =>
  ({ status, body: { ok: false, reason, message } });

export async function handleUpload(
  deps: UploadDeps,
  req: { authorization: string; contentType: string; contentLength: number; read: () => Promise<Uint8Array> },
): Promise<UploadResult> {
  if (!/^Bearer [\w.-]+$/.test(req.authorization)) return fail(401, "login", "Please log in again to add a photo.");
  const user = await deps.userFromLogin(req.authorization);
  if (!user) return fail(401, "login", "Please log in again to add a photo.");
  if (!TYPES.test(req.contentType.split(";")[0].trim().toLowerCase())) {
    return fail(415, "type", "That file isn't a photo Asili can use. Try a JPEG or PNG photo.");
  }
  if (req.contentLength > MAX_UPLOAD_BYTES) return fail(413, "size", "That photo is too big. Try another one.");
  if (!(await deps.claim(user))) {
    return fail(429, "limit", "You can add up to 60 photos a day, and you need a shop first. Please try again tomorrow.");
  }
  const photo = await req.read();
  if (photo.byteLength === 0) return fail(400, "empty", "The photo didn't arrive. Please try again.");
  if (photo.byteLength > MAX_UPLOAD_BYTES) return fail(413, "size", "That photo is too big. Try another one.");
  let small: Uint8Array, large: Uint8Array;
  try {
    [small, large] = await Promise.all([deps.resize(photo, SMALL_WIDTH), deps.resize(photo, LARGE_WIDTH)]);
  } catch {
    return fail(422, "unreadable", "Asili couldn't read that photo. Try taking it again.");
  }
  const id = deps.newId();
  const smallUrl = await deps.store(`photos/up-${id}-s.webp`, small);
  const largeUrl = await deps.store(`photos/up-${id}-l.webp`, large);
  return { status: 200, body: { ok: true, small: smallUrl, large: largeUrl } };
}
