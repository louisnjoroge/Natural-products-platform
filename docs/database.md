# Database (Supabase)

- **Project:** `asili` (ref `ufhyhcnzcluztruajxpa`), organization "Asili", **Free plan**, region **eu-central-1 (Frankfurt)**.
- **App server region:** Vercel functions run in `fra1` (Frankfurt) to sit next to the database.
- **Address:** https://ufhyhcnzcluztruajxpa.supabase.co
- **Keys in Vercel (all environments):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  Both are public by design (they ship inside the app); data is protected by row-level security.
  No secret/admin key is stored in the code or in Vercel.
- **Migrations applied (same files as `supabase/migrations/`):** `init`, `shown_categories`, `supabase_hardening`, `synced_makers`, `maker_accounts`, `phone_login`, `size_prices`, `delete_my_account`, `security_fixes` (audit: profiles read-only for users, test shop moves only after a confirmed phone, no direct order creation), `maker_approval` (website products wait for the maker's OK; whose "helps with" it is; sample makers not verified; suspended makers' products hidden), `recommendations_limits`, `remove_unused_search` (the database's unused copy of search removed; search lives in `web/lib/search.ts`).
- **Website sync:** Mugzie's and Liafro are makers in the database (`synced_from`). The app reads products from the
  `catalog_products` view; when a synced maker is older than an hour it refreshes from their website **after** the page
  is sent (Next.js `after`). Writes go through `sync_maker_products(token, maker, products)`, which only accepts the
  sync token. The token lives in Vercel (`ASILI_SYNC_TOKEN`, sensitive); the database stores only its SHA-256 fingerprint
  (`private.sync_secrets`). An empty read never hides products; products removed from a site are hidden, not deleted.
- **Fallback:** if the database can't be reached, the app uses its built-in sample data and reads websites directly.
- **Sample data:** `supabase/seed.sql` (made-up demo makers) is loaded.
- **Security advisor:** no issues after hardening (10 Dec 2026).
- **Free plan note:** Supabase pauses free projects after about a week without activity. A free scheduled check
  (`.github/workflows/keep-awake.yml`) asks it one small question every 3 days so it stays awake; if it ever pauses,
  restore it with one click in the dashboard.

- **Maker accounts:** makers log in with their phone number and a 6-digit code (Supabase phone login). While testing,
  only the **test numbers** listed in the dashboard can log in, each with a fixed code (no message sent, free). Any other
  number reaches the "send code" step (`public.asili_send_code`, the Send SMS hook), which refuses politely for now;
  later it sends codes by WhatsApp with SMS as backup. A profile is created automatically; a confirmed phone is recorded
  on it, and a test shop made earlier with the old anonymous login moves to the verified account with the same number.
  Makers can also log in with **Google** or **Facebook** (buttons appear only once switched on in Supabase), and can
  connect several ways to one account from their shop page ("Ways to log in"), so phone, Google and Facebook all open
  the same shop. Needs: Authentication → URL Configuration (site + `/auth/callback` redirect) and "Allow manual linking".
  Each account may create **one** shop and manage only its own shop, products and pickup points (row-level security).
  Status, verification, plan, label, sync and owner fields are set by the database (`makers_guard`, `products_guard`),
  never by the phone. Testers can delete their own test shop.
- **Labels:** `makers.data_origin` = sample / test / live. See `docs/go-live-checklist.md`.
- **Accepted advisor notes:** `sync_maker_products` is callable over the API by design (refuses without the token);
  `private.sync_secrets` has no access policies by design (nobody reads it).
- **Dashboard settings (Authentication → Sign In / Providers → Phone):** phone login on; Send SMS hook =
  `public.asili_send_code` (Postgres function); test numbers and codes with an end date, written as `254` + number without the leading 0 + `=` + code, comma-separated
  (e.g. `254700000101=123456`). "Allow anonymous sign-ins"
  can be switched off now that phone login works.

## Not yet
- Orders need update rules (row-level security) before in-app ordering with M-Pesa codes is built.
