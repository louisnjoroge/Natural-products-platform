# Where we left off

_Updated 15 Dec 2026 (photo tool built). Keep to half a page; history goes in thinking-log-archive.md._

**Live (test):** https://natural-products-platform.vercel.app · admin at /admin · database: Supabase `asili`
(Frankfurt, free plan) · code: GitHub `louisnjoroge/Natural-products-platform`.

**What works:** buyer search (product or concern), maker pages, product pages with sizes and exact prices, basket
with one WhatsApp order per maker, map and directions, "Report a problem". Makers: login (invited test numbers or
Google), shop, products, pickup points, website import. Admin: approve or lock shops, fix maker details, verify,
hide or move products, buyer reports, recommendations, websites not read, settings (shelves, concerns, areas), reports (searches, searches that found nothing, orders sent per maker, shelves, photos), log. Checks: about 100 app checks and
all database checks on every change.

**Test makers (7, synced from their websites):** Mugzie's Naturals (Nakuru), Liafro (Nairobi pop-ups), Bahari Coconut,
Double C Products (Starmall, CBD), Julez Naturals (Mithoo Biashara Centre, CBD), Organic Cravings, Mahogany Organics.
Six made-up sample makers are still visible.

**Next (code), in order:**
1. Check the photo tool on the live site (copies appear within minutes of visits; search page should drop from ~2.5 MB
   to under 0.5 MB). Then **photo upload from the phone** (docs/photo-upload-plan.md, waiting for go-ahead): most
   makers Asili will approach have no website, and today a hand-added product can't have a photo. Then the other design fixes from docs/design-audit-2026-12-15.md (owner to choose which).
2. Real login codes by WhatsApp (SMS backup) together with the invisible bot check.
3. Later: in-app orders with M-Pesa code confirmation; a screen for website makers to choose automatic publishing.

**Before inviting beta testers:** lock or hide the six sample makers (their numbers may belong to strangers);
set the privacy contact; accept the data processing agreements; try the site on a budget Android phone.

**Waiting on you:**
- Change the admin phone number's fixed test code in Supabase to a private one.
- Towns or pickup points: Organic Cravings, Mahogany, Bahari. Double C: exact shop pin and delivery area. Liafro:
  WhatsApp number and shop hours.
- Privacy contact (`NEXT_PUBLIC_PRIVACY_CONTACT` in Vercel); Supabase and Vercel data processing agreements.
- For your lawyer: maker terms to say Asili keeps resized copies of product photos and deletes them when a maker leaves.
- Meta developer app (free test number) and Meta business verification.

**Parked:** subscription prices, Circle reward, final app name (check "Asili" trademark), paid accounts at launch,
"Get it for me" fees and courier partner.
