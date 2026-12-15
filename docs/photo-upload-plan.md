# Photo upload from the phone

**Built 15 Dec 2026** as planned below. Code: web/components/product-form.tsx (photo section), lib/photo-shrink.ts
(phone side), app/api/photo/route.ts + lib/photo-upload.ts (server), database: supabase/migrations/20261218010000_photo_upload.sql.
Products from a maker's website keep their website photo (the form says so). Not built: "Product saved; photo didn't
send" fallback is simpler: the form waits for the photo, and a failed photo shows a message without losing the form.

## Original plan

_15 Dec 2026. Most makers Asili will approach have no website. Today a maker adding a product by hand can't add a
photo at all (the form has no photo field), and products without a photo can't be featured._

## What the maker sees
On "Add a product" and "Edit product": **Add a photo**, which offers **Take a photo** or **Choose from gallery** (the phone
shows both). A preview appears straight away with "Change" and "Remove". Saving works as before. On a slow
connection: "Sending photo…" with the product kept if the photo fails ("Product saved; photo didn't send, try
again").

One photo per product to start (the buyer pages show one). More photos later, if makers ask.

## How it works
1. **On the phone:** the photo is turned the right way up and shrunk to about 1600 px before it is sent: a 4–6 MB
   camera photo becomes about 300–500 KB, which saves the maker's data bundle and works on slow networks. Plain
   browser features only, so budget Android phones work.
2. **Asili's server:** accepts it only from a logged-in maker with a shop; photo files only; at most 5 MB; refuses
   pictures too big to unpack safely. It then uses the same tool as for website photos: small (320 px) and large
   (900 px) copies, hidden data (including location) removed, kept in the photo storage. **The original is not
   kept.**
3. **Saving the product:** the product's photo is the large copy; the database fills in the small one itself, and
   only accepts photos from Asili's photo storage for this (the maker can't point it at other copies' details).
4. **Clean-up:** photos that were sent but never saved with a product (the maker gave up), replaced photos, and photos
   of deleted products or makers are removed by the existing daily clean-up.

## Limits and costs
- About 100 KB stored per photo; 1,000 makers × 20 products ≈ 2 GB. That's over the free storage (1 GB), so this
  becomes part of the paid hosting at launch (already on the go-live checklist).
- Upload size stays under the hosting's limit for one request (about 4.5 MB), thanks to the shrinking on the phone.
- Abuse: only logged-in makers with a shop; a limit of about 60 photos a day per maker.

## Rules
- Maker terms (for the lawyer): the maker confirms they own the photo or may use it; Asili keeps resized copies while
  the product is listed. Same line as for website photos.
- Suggest, don't force: a short tip on the form ("Good light, product on a plain background"), never a rejection for
  looks.
- Photos of people: nothing extra for now; admins can already hide a product with a reason.

## Checks (written before the code)
A photo from a logged-in maker comes back as two small copies without hidden data; visitors, logged-in people without
a shop, non-photos, oversized files and too-large pictures are refused; a maker can't attach a photo to another
maker's product; a product saved with an uploaded photo shows the small copy in lists straight away; a photo sent but
never saved is cleaned up the next day; the form keeps the product if the photo fails.

## Size of the job
Medium, smaller than the photo tool: the resizing, storage and clean-up exist. New: the photo button with phone-side
shrinking, the upload step on the server, and the database accepting uploaded photos.
