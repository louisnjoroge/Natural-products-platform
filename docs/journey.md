# Asili — Thinking Log & Where We Left Off

This file tracks how the idea has evolved. When a new concept comes in, it gets logged here, checked against the guiding principle, and the "Where we left off" section is updated.

## Standing rules
- No other brands are named in the product, screens or docs. Brands mentioned in conversation are for ideas and context only.

## Guiding principle (the filter for every new idea)
**Asili is an aggregator.** It helps buyers find artisans and their products. No stock, no consignment, no premises, no holding makers' money. Asili doesn't own or distribute any product; its responsibility is the efficiency of the connection.

## Where we left off
_Updated 1 Dec 2026, 22:05_

- **Done:** buyer app (9 screens incl. "Get it for me"), maker app (4 screens), brand (logo: leaf in a drop, animated welcome, buyer + artisan landing pages), live prototype on GitHub Pages, product brief with decisions log.
- **Just done:** maker onboarding (sign-up, 3 ways to add products, connect website with permission, review imports, add product) + personal storefront + share link/QR.
- **Design gaps, by priority:**
  1. Maker onboarding: sign up / claim page, **3 ways to add products** (connect website with permission, Instagram, by hand), review imports, add a product (photos, price, ingredients). **Done**
  2. Personal storefront + shareable link / QR (new idea). **Done**
  3. Buyer: product page when in stock, order status, rate & review, filters (paraben-free etc.). (Follow + no-results: done)
  4. Maker: orders list, "Not received" dispute path, subscription payment.
  5. Phone-number login with SMS code (both sides).
  6. Admin back office: verify makers, handle reports (internal, later).
- **Open:** lawyer review of disclaimer + health-claim wording (KEBS, Pharmacy and Poisons Board); seed list of ~30 concerns.
- **Then:** interview 5–10 makers; set "Get it for me" fees + courier partner; real database schema.
- **Parked / waiting on you:** subscription prices, Circle reward, courier partner, final app name (check "Asili" trademark/business name).
- **Later:** swap illustrations for real product photos from the first makers.

## Idea log (newest first)

| Date | Idea / input | Outcome |
|---|---|---|
| 1 Dec | Keep "Get it for me" fully there but hidden until platform confidence | **Done** — all entry points switched off in the live prototype; screen kept as a preview in the screens list; will be an on/off setting in the real app |
| 1 Dec | Move to real code. Must work on the budget Android phones common in Kenya; cost vs a regular web host? | **Proposed:** installable web app (works in the browser, add to home screen, no app store), light on data. Managed hosting: free while building, about $45/month (database $25 + hosting $20) at launch, plus SMS login codes at roughly KES 0.5–1.2 each. Regular shared hosting is cheaper per month but needs a developer to run the server; not recommended for a non-coder. Awaiting go-ahead |
| 1 Dec | Don't name other brands anywhere; brands in conversation are only for ideas and context | **Standing rule** — removed from screens, canvas notes and docs |
| 1 Dec | Asili doesn't own or distribute products; responsibility ends at the efficiency of the aggregation | **Adopted** — added to guiding principle, disclaimer page and buyer footer |
| 1 Dec | Wording "helps with" + disclaimer: platform claims no cures; taps into traditional remedies people choose to use | **Done** — disclaimer page, short version on buyer page and concern search, maker tick-box when listing; draft in docs/disclaimer.md for lawyer review |
| 1 Dec | Problem-first search: buyers search by concern (dry scalp, dark spots), intelligence learns what Kenyans search for; concern search on each maker's page; AI helps less-digital makers write accurate listings | **Done** — concern chips on home, concern results screen, concern search inside storefront, listing helper for makers, artisan pitch updated. Guardrail: cosmetic wording only ("helps with"), no cure/treat claims; buyers told to see a doctor for serious problems. Data: Asili's own searches + public search trends + makers' listings (with consent) |
| 1 Dec | Buyer-side confidence that Asili connects them to artisans; buyers recommend makers who aren't listed | **Done** — "We connect. You buy direct." section on buyer page, "Recommend a maker" screen, no-results screen leading to it. Growth loop: buyers bring their favourite makers |
| 1 Dec | Seller-side reassurance: no cut beyond platform fees; makers fully control their page; replaces need for own website/ERP | **Done** — "You're in control" section on artisan page (money, page, no website needed, know your numbers, free to leave), new FAQs, notes in onboarding and share screen |
| 1 Dec | Include makers who have their own websites; list their links and, with permission, read product details from their site | **Adopted** — aggregator fit; replaces scraping with consent. Maker approves imported items; site keeps stock in sync; buyer can order on Asili or "Buy on their website" |
| 1 Dec | Each artisan gets a personalised storefront / link buyers can return to | **Done** — storefront with Follow, shop link asili.co.ke/<name>, QR packaging sticker; custom look is Pro |
| 1 Dec | What's missing from the design? | Gap list above |
| 26 Nov | Logo inside the turmeric/gold sun on welcome | **Done** — dark forest logo on gold for contrast; top logo removed |
| 26 Nov | Logo: go with the drop "for now"; make welcome immersive | **Done** — illustrated still life (honey jar, goat milk soap, oil bottle, turmeric, leaves) with gentle motion; real photos later |
| 26 Nov | Welcome: shopping examples (goat milk soap, sulphate-free shampoo, essential oils); login moved inside each path | **Done** |
| 26 Nov | Logo + mobile landing pages for buyers and artisans | **Done** |
| 26 Nov | Track my thinking and remind me where we left off | This file |
| 26 Nov | Hub that holds stock "in trust" for Get it for me | **Rejected** — conflicts with aggregator principle (consignment, overheads) |
| 26 Nov | Asili is purely an aggregator | **Adopted** as guiding principle |
| 26 Nov | "Get it for me" — platform sources from several shops at a premium | **Adopted**, partner-run: buyers pay makers directly, courier partner delivers, Asili charges one premium fee |
| 26 Nov | Makers handle their own money; buyer and seller match M-Pesa codes | **Adopted** — maker's confirmation decides (fake SMS risk) |
| 26 Nov | Flat listing fee + extra for micro-ERP | **Adopted** — ERP pitched as eTIMS compliance |
| 26 Nov | Host on GitHub, build in the open | **Done** — repo + GitHub Pages |
| 26 Nov | Maker-side screens | **Done** — Today, Stock, eTIMS invoice, Circle |
| 25 Nov | List-first results (2B) over map-first | **Adopted** — map behind a toggle |
| 24 Nov | Design the buyer app, delivery-app style | **Done** — 6 screens |
| 24 Nov | Review of the earlier AI brainstorm | Kept: product search, maker pages, Circles, subscription, micro-ERP. Flagged: stale stock, scraping risk, home locations, eTIMS opportunity, expansion too early |
| 16–24 Nov | (Earlier AI brainstorm) Map-first search, scraping ratings, Co-Op Circles, subscription, micro-ERP, US/EU expansion | Expansion parked; export ruled out |
