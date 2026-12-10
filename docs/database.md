# Database (Supabase)

- **Project:** `asili` (ref `ufhyhcnzcluztruajxpa`), organization "Asili", **Free plan**, region **eu-central-1 (Frankfurt)**.
- **App server region:** Vercel functions run in `fra1` (Frankfurt) to sit next to the database.
- **Address:** https://ufhyhcnzcluztruajxpa.supabase.co
- **Keys in Vercel (all environments):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  Both are public by design (they ship inside the app); data is protected by row-level security.
  No secret/admin key is stored in the code or in Vercel.
- **Migrations applied (same files as `supabase/migrations/`):** `init`, `shown_categories`, `supabase_hardening`, `synced_makers`.
- **Website sync:** Mugzie's and Liafro are makers in the database (`synced_from`). The app reads products from the
  `catalog_products` view; when a synced maker is older than an hour it refreshes from their website **after** the page
  is sent (Next.js `after`). Writes go through `sync_maker_products(token, maker, products)`, which only accepts the
  sync token. The token lives in Vercel (`ASILI_SYNC_TOKEN`, sensitive); the database stores only its SHA-256 fingerprint
  (`private.sync_secrets`). An empty read never hides products; products removed from a site are hidden, not deleted.
- **Fallback:** if the database can't be reached, the app uses its built-in sample data and reads websites directly.
- **Sample data:** `supabase/seed.sql` (made-up demo makers) is loaded.
- **Security advisor:** no issues after hardening (10 Dec 2026).
- **Free plan note:** Supabase pauses free projects after about a week without activity; restore it with one click in the dashboard.

## Not yet
- Makers' details (names, areas, pickup points) are still read from code; they move to the database with real sign-up.
- Orders need update rules (row-level security) before in-app ordering with M-Pesa codes is built.
