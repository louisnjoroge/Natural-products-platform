# Asili — Thinking Log & Where We Left Off

This file tracks how the idea has evolved. When a new concept comes in, it gets logged here, checked against the guiding principle, and the "Where we left off" section is updated.

## Standing rules
- No other brands are named in the product, screens or docs. Brands mentioned in conversation are for ideas and context only.

## Guiding principle (the filter for every new idea)
**Asili is an aggregator.** It helps buyers find artisans and their products. No stock, no consignment, no premises, no holding makers' money. Asili doesn't own or distribute any product; its responsibility is the efficiency of the connection.

## Where we left off
_Updated 9 Dec 2026_

- **App online (test):** https://natural-products-platform.vercel.app
- **Done (code):** buyer side (search by product or concern, storefronts, product pages); maker side in demo mode (phone login, sign-up, add product, stock, **website import**); towns outside Nairobi + "delivers countrywide"; suggest-only wording.
- **Test makers live (synced from their sites):** Mugzie's Naturals (Nakuru, countrywide; probably no pickup point — fine) and Liafro (Nairobi, pop-up shops at Village Market and Yaya Centre; shop hours still to get).
- **Shown to buyers (for now):** body, face and hair care only; candles, teas, snacks, gift sets and accessories are listed but hidden.
- **Database:** Supabase project live (Frankfurt, free plan); see docs/database.md.
- **Next (code):** in-app orders with M-Pesa code confirmation (orders need their update rules first); choose an SMS provider; in-app orders with M-Pesa code confirmation.
- **Next (business):** interview 5–10 makers; seed list of ~30 concerns (growing: 16 now); "Get it for me" fees + courier partner (later).
- **Parked / waiting on you:** subscription prices, Circle reward, final app name (check "Asili" trademark/business name), accounts (database, hosting upgrade) when going live.

## Idea log (newest first)

| Date | Idea / input | Outcome |
|---|---|---|
| 10 Dec | Mark all test data; plan for go-live | **Adopted: label now, separate at launch.** Every maker labelled sample / test / live (buyers see "Sample maker" or "Test listing"); today's Supabase project is the test database; production starts empty at launch; real makers move across only with written agreement; test sign-ups deleted, never copied. Checklist: docs/go-live-checklist.md |
| 10 Dec | Switch the app to the database, step 2: makers + sign-up | **Built** — buyer pages read makers from the database; makers sign in (anonymous session per phone while testing, upgrades to verified SMS login later), create one shop, add products, import from their website, set stock and pickup points — saved for real and visible to buyers as Test listings. Database guards protected fields; 20 database checks pass. Needs: "Allow anonymous sign-ins" switched on in Supabase |
| 10 Dec | Switch the app to the database, step 1 (and fix slow maker pages) | **Done** — products now load from Supabase; Mugzie's and Liafro are stored in the database and refreshed from their websites in the background at most hourly (buyers never wait); protected sync door (token in Vercel, only its fingerprint in the database); stable product links kept. Liafro's site was slow to answer from the new server, so background reads now wait up to 25s and retry every 15 min if a site fails; pages never wait. Next: makers' details + real sign-up and adding products |
| 10 Dec | Set up Supabase on the free plan | **Done (database live, app not yet switched)** — project "asili" in Frankfurt; design, shown categories and sample data loaded; security advisor issues fixed (buyer view checks the asker's permissions, Circles helper made private, search add-on moved, functions pinned) → **0 issues**; real-visitor checks pass; public address and key added to Vercel; app server moved to Frankfurt. Next: switch the app to read and write the database |
| 10 Dec | Fairness for featured picks + refinements | **Done** — honest label ("Good for today's weather" / "Suits the season"; "Popular now" only once real search data feeds it), photo required, equal turns in a fixed queue (just-shown maker waits; all makers within a few days; new makers join the queue), products within each maker also rotate. Paid "Sponsored" slot parked as an open question |
| 10 Dec | Featured product → feature a *problem*, driven by the current weather in the buyer's town | **Done** — "Popular now" on the shop home: weather (Open-Meteo, per town, hourly) picks the concern (dry air → dry skin/lips/heels; cold nights → dry skin, eczema-prone; humid heat → body odour, breakouts; rain → itchy scalp, dandruff; strong sun → dark spots), with a "why you're seeing this" line; Kenya season calendar as fallback (Jan–Feb hot & dry, Mar–May long rains, Jun–Aug cool & dry, Sep warm, Oct–Dec short rains). Fair: one product per maker, daily rotation, never paid. Later: add real Asili search data once the database is connected. Open-Meteo free tier is non-commercial → paid plan at launch |
| 10 Dec | Maps: Google, Petal (Huawei) or Microsoft instead of OpenStreetMap? | **Keep OpenStreetMap** — free, no account, no usage cap. Google: ~10k free map loads/month then paid; Petal: web map paid per load (monthly coupon for company accounts); Microsoft: Bing Maps retired, Azure Maps ~5k free/month. Map choice doesn't affect which phones work (it's a website) |
| 10 Dec | Directions on our own map, like Google Maps | **Done** — "Directions" on each pickup point/shop: route line, time, distance, Drive/Walk, turn-by-turn steps; uses phone location only if allowed (else the buyer's area); "Navigate in my phone's map app" opens a chooser on Android (Google Maps, Petal Maps…). Free OpenStreetMap routing for testing (fair use); swap to paid/self-run routing at launch. Matatu routes not included |
| 9 Dec | List everything, but only show body, face and hair care for now | **Done** — every category stays listed and synced; buyers only see soaps, bath & body, butters & creams, oils, essential oils, face, lips, beard and hair. Hidden for now: candles, herbal teas, snacks, gift sets, accessories (e.g. soap decks). One switch per category to show them later |
| 9 Dec | Second test maker: Liafro (liafro.com) | **Done** — 51 products imported; pop-up shops at Village Market + Yaya Centre listed as shops; new category "Candles & home scents" and Gigiri area; importer fixes (candles, foot soaks, size options only for multi-size products). To confirm with Liafro: OK to list, WhatsApp number, shop hours |
| 9 Dec | Mugzie's pickup point | Likely none — fine: they show by area (Nakuru) and in "Delivering countrywide" |
| 2 Dec | Many makers have pickup stations; some have physical shops. Are Mugzie's items live? | **Done** — makers list pickup points & shops (public, exact on map; home stays private), distance uses the nearest place; Mugzie's connected as a labelled **test listing**: products sync from their website hourly, with photos, in search, map and their shop page; test site kept out of search engines |
| 2 Dec | Map feature missing on the buyer side | **Done** — List \| Map switch on search results (price pins on an OpenStreetMap map, pins show the maker's area only), "See on map" for all makers near you; countrywide makers listed under the map |
| 1 Dec | Maker OK for testing. Sentiments are owned by the seller: suggest better wording, don't force; seller responsible for their page; calm tone (they already sell at markets). Then build the rest | **Done** — suggest-only wording everywhere (app, database, disclaimer, canvas); responsibility accepted once at sign-up; website importer live (WooCommerce + Shopify, review screen); towns outside Nairobi + "delivers countrywide"; new categories and concerns |
| 1 Dec | Test website import with a real maker (Mugzie's Naturals) | **Works** — WooCommerce public product list read in one go (~47 products, prices, sizes, stock, ingredients). Findings: most descriptions use health claims → flag-and-suggest step is essential; new concerns (stretch marks, chapped lips, razor bumps); maker is in Nakuru → need towns outside Nairobi + "delivers countrywide". Report: docs/import-tests/mugzies-naturals.md |
| 1 Dec | Free way to test phone login? Then maker sign-up + adding products | **Done (demo mode)** — login code shown on screen (123456), no SMS, saved on the phone; maker sign-up, add product with cure/treat wording check (English + Swahili), one-tap stock, shop preview. Real SMS later: database test numbers with fixed codes once an SMS provider is set up |
| 1 Dec | Put the real app online for testing | **Done** — https://natural-products-platform.vercel.app (free test hosting, auto-updates on every push; Vercel connector linked) |
| 1 Dec | Write the code, keep everything in GitHub for now | **Started** — database (tested: 13 checks) + buyer-side web app on sample data + automatic checks on every push. Stack: installable web app, managed database later |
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
