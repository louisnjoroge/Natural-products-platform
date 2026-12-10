# Database (Supabase)

- **Project:** `asili` (ref `ufhyhcnzcluztruajxpa`), organization "Asili", **Free plan**, region **eu-central-1 (Frankfurt)**.
- **App server region:** Vercel functions run in `fra1` (Frankfurt) to sit next to the database.
- **Address:** https://ufhyhcnzcluztruajxpa.supabase.co
- **Keys in Vercel (all environments):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  Both are public by design (they ship inside the app); data is protected by row-level security.
  No secret/admin key is stored in the code or in Vercel.
- **Migrations applied (same files as `supabase/migrations/`):** `init`, `shown_categories`, `supabase_hardening`.
- **Sample data:** `supabase/seed.sql` (made-up demo makers) is loaded.
- **Security advisor:** no issues after hardening (10 Dec 2026).
- **Free plan note:** Supabase pauses free projects after about a week without activity; restore it with one click in the dashboard.

## Not yet
- App still reads sample data from code; switching it to the database is the next step.
- Orders need update rules (row-level security) before in-app ordering with M-Pesa codes is built.
