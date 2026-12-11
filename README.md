# Natural Products Platform (working name "Asili")

A marketplace that helps buyers in Nairobi find natural products (soaps, body care, teas, snacks) from the nearest local makers, and gives makers simple tools to sell, invoice and track stock.

## What's here

| Folder | What it is |
|---|---|
| [`docs/`](docs/product-brief.md) | Product brief, decisions log and open questions |
| [`prototype/`](prototype/index.html) | Clickable design prototype (static pages, sample data) |
| [`web/`](web/) | **The real app** (installable web app, works on budget Android phones) |
| [`supabase/`](supabase/) | **The database**: structure (`migrations/`) and sample data (`seed.sql`) |
| [`db/tests/`](db/tests/) | Automatic checks that the database follows the product rules |

## Prototype screens

Brand & first impression: `index.html` (welcome: shopping or making), `for-buyers.html`, `for-makers.html`, `logo.html`.

1. `app.html` — Home: search first, categories, makers near you
2. `results.html` — Results list, nearest first (default), with List | Map toggle
3. `map.html` — Map view of the same results
4. `maker.html` — Maker page with WhatsApp / Instagram / Facebook and Circle partners
5. `product.html` — Sold out → a Circle partner covers the order
6. `checkout.html` — Delivery choice; buyer pays the maker directly and confirms with the M-Pesa code
6b. `basket.html` — "Get it for me" (premium): multi-maker basket; buyer pays makers directly, a courier partner delivers. **Built but switched off**: no links to it in the live prototype until launch (see `FEATURES` in the build).

Maker app (Pro tier):

7. `maker-home.html` — Today: open/closed, new orders, alerts, weekly summary
8. `maker-stock.html` — Quick stock update (Available / Low / Out)
9. `maker-invoice.html` — KRA eTIMS invoice with M-Pesa request
10. `maker-circle.html` — Circle partners, invites and cover settings

Maker onboarding & storefront: `join.html`, `join-add-products.html`, `join-website.html`, `join-review.html`, `add-product.html`, `shop.html` (personal storefront), `share-shop.html` (link + QR).

`screens.html` lists every screen in one place.

All makers, prices and ratings in the prototype are **sample data**.

## Viewing the prototype

- **Locally:** open `prototype/index.html` (welcome) or `prototype/screens.html` (all screens) in a browser (best at phone width).
- **Online:** published with GitHub Pages via `.github/workflows/pages.yml` once Pages is enabled (Settings → Pages → Source: GitHub Actions).

## The real app (in progress)

**Status:** buyer side works on built-in sample data.

**Try it:** https://natural-products-platform.vercel.app (test hosting, free plan; updates automatically on every push to `main`).

What works now:
- Welcome page (shopping or making), shop home with area picker
- Search by product **or by concern**, as a list or on a **map** (List | Map switch) ("my scalp is dry and itchy", "ngozi kavu"), typo-tolerant, nearest first
- Maker storefront with search inside the shop, Circle partners, WhatsApp / Instagram / website links
- Product page with "How to buy" (pay the maker's Till directly / WhatsApp) and Circle cover when sold out
- Recommend a maker, About our products (disclaimer), For makers page
- **Maker side (demo mode):** phone login (code shown on screen: 123456), start your shop (incl. "delivers countrywide"), **bring in products from your website** (the two most common online-shop builders), add products with an optional "helps with" wording tip, one-tap stock (Available / Low / Out), "Nothing changed", preview your shop. Saved only on that phone until the database is connected.
- Installable on the phone's home screen
- "Get it for me" is **switched off** (`web/lib/features.ts`)

Coming next: connect the real database (real accounts, SMS codes, makers visible to buyers), in-app orders with M-Pesa code confirmation.

### Automatic checks
Every push runs the **Checks** workflow (Actions tab):
- **Database tests** build the database from scratch and check the rules: concern search (English + Swahili), typos, sold-out hidden, stale stock shows "Ask maker", Circles need both sides, M-Pesa code flow, reviews only after confirmed orders, no publishing without the no-cure-claim agreement, invoice numbering, "Get it for me" off.
- **Web app** runs the search tests, type check and a full build.

A green tick means everything passed.

### Stack
- Web app: Next.js (React), installable web app; deploy to Vercel later (root folder `web`)
- Database: PostgreSQL on Supabase (with logins by phone + SMS code and photo storage)
- Payments: buyers pay makers directly; orders confirmed by M-Pesa code match (maker confirms). Asili never holds stock or makers' money.
- Tax invoices: KRA eTIMS (Pro)

### For a developer
```bash
cd web && npm install && npm run dev      # app on http://localhost:3000
npm test                                  # search logic tests
PGHOST=... PGUSER=... bash db/tests/run.sh   # database tests (needs PostgreSQL 15+)
```
Buyer pages get their data through `web/lib/catalog.ts` (the database's `catalog_products` / `catalog_makers` views, or the built-in sample data); search runs in `web/lib/search.ts`; makers' websites are kept up to date by `web/lib/website-sync.ts`; prices and sizes follow `web/lib/pricing.ts`; a maker's login and shop live in `web/lib/maker/`.
