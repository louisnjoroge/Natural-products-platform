// Resizes one product photo with the resizing library (sharp). Server only.
// Refuses very large pictures (a small file can unpack into a huge picture), turns the photo the
// right way up, and writes a compressed copy WITHOUT any hidden data (camera, location, etc.):
// the library drops it unless asked to keep it.
export const MAX_PIXELS = 40_000_000;

export async function resizePhoto(photo: Uint8Array, width: number): Promise<Uint8Array> {
  const sharp = (await import("sharp")).default;
  return new Uint8Array(await sharp(photo, { limitInputPixels: MAX_PIXELS, failOn: "error" })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 72 })
    .toBuffer());
}
