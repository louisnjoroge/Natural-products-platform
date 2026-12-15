# Go-live checklist

_Agreed 10 Dec 2026: **label now, separate at launch.**_

## How test data is kept apart
- Every maker is labelled **sample** (made-up demo makers), **test** (real businesses testing with us, and anyone who
  signs up during testing) or **live** (after launch). Products, pickup points and orders belong to a maker, so they
  carry the same label.
- Buyers see "Sample maker (made up for testing)" or "Test listing" on these shops.
- Today's Supabase project (`asili`, Frankfurt) is the **test database**. At go-live we create a **new, empty
  production project**. Nothing moves across automatically.

## Before launch
**Data and people**
- [ ] Create the production Supabase project (paid plan: daily backups) and apply all migrations from `supabase/migrations/`. Do **not** load `seed.sql`.
- [ ] Move real makers across one by one, each with **written agreement** to be listed (Mugzie's, Liafro if they agree).
- [ ] Delete test sign-ups (phone numbers, names) from the test database; never copy them to production (Kenya Data Protection Act).
- [ ] Tell testers clearly that the test version is a test (shown on maker screens already).

**Accounts and keys**
- [ ] Google login: publish the consent screen (needs privacy policy page + domain); Facebook login: Meta app review and switch the app to Live.
- [ ] Real codes: point the "send code" step (`asili_send_code`) at WhatsApp (verified Asili number) with SMS backup; remove all test numbers; make sure anonymous sign-ins are off.
- [ ] Point Vercel's production settings at the production database (new address and publishable key).
- [ ] Admin login: switch on the second step (authenticator app) and make `is_admin()` require it.
- [ ] Make a new website-sync token for production (`ASILI_SYNC_TOKEN`); never reuse the test one.
- [ ] Keep the test database for test versions of the app (Vercel preview deployments).

**Paid services**
- [ ] Weather: Open-Meteo paid plan (the free plan is non-commercial only).
- [ ] Directions: paid or self-run routing instead of the free public server.
- [ ] Vercel: paid plan (the free plan is for non-commercial use only). Production needs its own photo storage connected (copies are made again automatically).

**Legal and trust**
- [ ] Data protection: finish `docs/data-protection.md` (privacy notice, rights requests, processor terms, breach plan, ODPC registration check).
- [ ] Lawyer review of the disclaimer (`docs/disclaimer.md`), terms of use (`/terms`) and privacy notice (`/privacy`).
- [ ] Decide the checks behind "Verified maker" (phone + business details, as `/terms#verified` says) before marking anyone verified.
- [ ] Regulatory check on cosmetic wording (KEBS, Pharmacy and Poisons Board).

**Switch on**
- [ ] Allow search engines (remove `noindex` and the `robots.ts` block).
- [ ] Final run of all checks; open the live site on a budget Android phone.
