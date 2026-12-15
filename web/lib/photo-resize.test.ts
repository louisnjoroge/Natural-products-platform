// The real resizer. Needs the resizing library, which is installed on GitHub's checks and the
// hosting, but not in every workspace: there the test is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resizePhoto } from "./photo-resize";

const loadSharp = () => import("sharp").then((m) => m.default).catch(() => null);
const NOT_HERE = "resizing library not installed here";

test("a big photo with hidden location data comes out small, as webp, with no hidden data", async (t) => {
  const sharp = await loadSharp();
  if (!sharp) return t.skip(NOT_HERE);
  const big = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#7a5" } })
    .withExif({ IFD0: { Copyright: "secret camera owner" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "1/1 17/1 0/1" } })
    .jpeg().toBuffer();
  assert.ok((await sharp(big).metadata()).exif, "the test photo should start with hidden data");
  const out = await resizePhoto(new Uint8Array(big), 320);
  const meta = await sharp(out).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 320);
  assert.equal(meta.exif, undefined);
  assert.ok(out.byteLength < 30_000, `small copy should be small, was ${out.byteLength} bytes`);
});

test("something that isn't a photo is refused", async (t) => {
  const sharp = await loadSharp();
  if (!sharp) return t.skip(NOT_HERE);
  await assert.rejects(resizePhoto(new TextEncoder().encode("<html>not a photo</html>"), 320));
});

test("a picture too big to unpack safely is refused", async (t) => {
  const sharp = await loadSharp();
  if (!sharp) return t.skip(NOT_HERE);
  const huge = await sharp({ create: { width: 10000, height: 5000, channels: 3, background: "#fff" } }).png().toBuffer();
  await assert.rejects(resizePhoto(new Uint8Array(huge), 320));
});
