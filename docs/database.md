# Database (Supabase)

- **Project:** `asili` (ref `ufhyhcnzcluztruajxpa`), organization "Asili", **Free plan**, region **eu-central-1 (Frankfurt)**.
- **App server region:** Vercel functions run in `fra1` (Frankfurt) to sit next to the database.
- **Address:** https://ufhyhcnzcluztruajxpa.supabase.co
- **Keys in Vercel (all environments):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  Both are public by design (they ship inside the app); data is protected by row-level security.
  No secret/admin key is stored in the code or in Vercel.
- **Migrations applied (same files as `supabase/migrations/`):** `init`, `shown_categories`, `supabase_hardening`, `synced_makers`, `maker_accounts`.
- **Website sync:** Mugzie's and Liafro are makers in the database (`synced_from`). The app reads products from the
  `catalog_products` view; when a synced maker is older than an hour it refreshes from their website **after** the page
  is sent (Next.js `after`). Writes go through `sync_maker_products(token, maker, products)`, which only accepts the
  sync token. The token lives in Vercel (`ASILI_SYNC_TOKEN`, sensitive); the database stores only its SHA-256 fingerprint
  (`private.sync_secrets`). An empty read never hides products; products removed from a site are hidden, not deleted.
- **Fallback:** if the database can't be reached, the app uses its built-in sample data and reads websites directly.
- **Sample data:** `supabase/seed.sql` (made-up demo makers) is loaded.
- **Security advisor:** no issues after hardening (10 Dec 2026).
- **Free plan note:** Supabase pauses free projects after about a week without activity; restore it with one click in the dashboard.

- **Maker accounts (testing):** makers sign in with an anonymous session tied to their phone (the phone number they type
  is recorded, unverified); a profile is created automatically. Each account may create **one** shop and manage only its
  own shop, products and pickup points (row-level security). Status, verification, plan, label, sync and owner fields
  are set by the database (`makers_guard`, `products_guard`), never by the phone. Testers can delete their own test shop.
- **Labels:** `makers.data_origin` = sample / test / live. See `docs/go-live-checklist.md`.
- **Accepted advisor notes:** `sync_maker_products` is callable over the API by design (refuses without the token);
  `private.sync_secrets` has no access policies by design (nobody reads it).
- **Needs one dashboard switch:** Authentication → "Allow anonymous sign-ins" (on while testing; off at launch).

## Not yet
- Orders need update rules (row-level security) before in-app ordering with M-Pesa codes is built.
