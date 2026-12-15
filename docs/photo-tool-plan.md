# Photo tool

**Built 15 Dec 2026.** As planned below, with these details: copies are stored in the hosting's photo storage
("asili-photos", Frankfurt; its key is only in the hosting's settings). Small copy 320 px wide (sharp on phones with
fine screens), large 900 px. The tool runs in the background after a page is sent, at most every 3 minutes per
server, 20 photos a run, 4 at a time; covers website and hand-added products alike. Clean-up runs once a day and
never removes a copy made in the last hour. Code: web/lib/photos-core.ts (steps), photos.ts (wiring),
photo-resize.ts, importers/fetch.ts (downloadImage); database: supabase/migrations/20261218000000_photo_copies.sql.

## Original plan

_15 Dec 2026. From design audit fix 1: a search page downloads ~2.5 MB of full-size photos for small thumbnails._

## The problem
Every photo is loaded straight from the maker's own website, at full size, every time. On a budget phone with
prepaid data that is slow (up to ~22 s per photo) and costly. Makers don't need to do anything to fix it.

## Options compared

| | A. Ask makers' sites for smaller copies | B. Hosting's built-in resizer | **C. Asili's own photo tool (owner's idea)** |
|---|---|---|---|
| How | Change the photo address so the maker's image service sends a small version | Hosting resizes each photo on first view, then caches it | When Asili reads a maker's website, it also makes two small copies of each new photo and keeps them |
| Works for | Some makers only (sites with an image service); plain sites send full size | All | All |
| Speed when the maker's site is slow or down | Still slow / missing | Slow on first view | Fast: photos come from Asili |
| Free-plan limits | None | 5,000 resizes a month; going over can pause the whole site for 30 days | 1 GB storage and 10 GB of photo traffic a month; going over stops photo copies for 30 days, so pages fall back to the maker's photo |
| Work | Small | Small | Medium |
| Extra | — | — | Removes hidden location data from photos; the same tool later lets makers add photos from their phone |

**Recommendation: C.** It's the only option that fixes every maker, survives a slow maker website, and grows into
"add a photo from your phone". The resizing happens once per photo, not on every view.

## How C works
- **When:** inside the website reading that already runs at most hourly per maker. Only photos that are new or changed
  are processed, up to about 20 per run, so a run stays short; the rest follow on the next run.
- **Each photo:** download safely (the same guard as the website reader: public addresses only, normal ports, every
  redirect checked), refuse files over 8 MB or not an image, turn it the right way up, remove hidden data (including
  location), make two copies: **small** (about 240 px wide, ~10–20 KB) for lists and **large** (about 900 px wide,
  ~60–120 KB) for the product page, in a modern compressed format.
- **Stored in:** the hosting's file storage (Vercel Blob). Its key lives only in Vercel's settings, like the sync token,
  never in the app or the browser. It can only write photos; it can't touch the database.
- **Pages:** lists use the small copy, the product page the large one, both with a soft placeholder of the right size so
  nothing jumps. If a copy doesn't exist yet, the maker's original is used.
- **Clean-up:** copies are deleted when a maker deletes their account or is removed, and a weekly sweep removes copies of
  products that no longer exist.

## Expected result
A search page drops from ~2.5 MB to roughly 0.3–0.5 MB. About 300 products × ~130 KB ≈ 40 MB stored (of 1 GB free).

## Rights and rules
- Asili now keeps resized copies of makers' photos while they're listed. Test makers agreed to photo display; the maker
  terms should say Asili may keep resized copies and deletes them when the maker leaves (for the lawyer).
- No new master key: the storage key can only write photos.
- Launch note: the hosting's free plan is for non-commercial use, so a paid hosting plan is needed at launch anyway.

## Checks (written before the code)
A large test photo carrying location data comes out small, in the new format, with no hidden data left; a file that is
too big or not an image is refused; internal addresses are refused; pages show the small copy when it exists and the
original when it doesn't; deleting a maker deletes their copies.
Note: the resizing library can't be installed in Claude's workspace, so those checks run on GitHub on every change.
