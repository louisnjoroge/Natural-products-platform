# Product Brief — Natural Products Marketplace (working name "Asili")

_Last updated: 11 Dec 2026_

## Guiding principle
**Asili is an aggregator.** It helps buyers find artisans and their products. It never holds stock, never takes goods on consignment, never runs premises, and never holds money for maker sales. It doesn't own or distribute any product; its responsibility is the efficiency of the connection. Every feature is checked against this.

## Vision
A marketplace for Kenyan natural-product makers (soaps, shampoos, creams, gels, teas, snacks). Buyers search for a product and find the nearest makers who have it. Each maker has their own page with priced products and links to WhatsApp, Instagram and Facebook. Start in Nairobi. The same software could later serve local makers in UK/EU/US cities (local marketplaces there, **not** cross-border export).

## Core features
1. **Product-first search, near me.** Search "goat milk soap" → results sorted nearest first.
2. **Delivery: deferred.** V1 = WhatsApp / buyer and seller arrange it; maker sets the delivery fee. Later: distance-based fee estimates, courier APIs.
3. **Maker profiles.** Makers claim and verify their page. Unverified listings show "Not yet verified" and no stars until real reviews exist.
4. **Circles (co-op cover).** Makers who know each other opt in to cover each other's sold-out items: "Vera is out today; her partner Wendy has it 2 km away." The fulfilling maker packs and delivers herself.
5. **Payments go straight to makers.** Buyers pay the maker's M-Pesa Till or number. The buyer pastes the M-Pesa code; the maker taps "Received" after checking their own M-Pesa. The maker's confirmation is what counts (fake SMS screenshots are common). Later, makers with a Buy Goods Till can connect it for automatic confirmation — money still goes direct to them.
6. **"Get it for me" (premium buyer service). Planned, switched off until the platform has earned trust.** Only a placeholder exists in the app today; it must be built before it can be switched on. Buyer builds one basket from several makers. Each maker confirms stock; the buyer pays each maker directly (code match as above); a courier partner collects and delivers one package. The buyer pays Asili one premium fee that covers coordination and the courier. Asili never handles the goods or the makers' money.
7. **Every maker belongs, including those with websites.** Makers can connect their website or online shop; with their permission Asili reads products, photos, prices and stock. The maker approves before anything goes live and can disconnect anytime. Buyers can order on Asili or buy on the maker's site.
8. **Personal storefront.** Each maker gets a shop page and link (asili.co.ke/<name>) with Follow (once buyers can have accounts; hidden until then), plus a QR sticker for packaging (planned). Custom look (cover, colour, featured products) is Pro.
9. **Recommend a maker.** Buyers who can't find a maker can recommend them (name, where to find them, what they make). Asili saves the business's details (nothing about the buyer) and invites the maker; joining is their choice. If they join, the buyer finds them in search.
10. **Problem-first search ("intelligence").** Buyers can search by concern ("dry, itchy scalp", "thinning edges") as well as by product, across Asili and inside a maker's own shop. Asili matches concerns to makers' listings, ingredients and tags. It learns from Asili's own searches, public search trends in Kenya/East Africa, and makers' listings (with consent).
11. **Listing helper for makers.** A maker describes a product in a few words (English, Swahili or Sheng); Asili suggests name, description, how to use, concerns it helps with and free-from tags. The maker edits and approves.
12. **Website import.** Makers with a website or online shop bring in all products at once, with permission. Works today with the two most common online-shop builders makers use in Kenya (their public product lists); others add by hand or with the listing helper.
13. **Pickup points & physical shops.** Makers list public places buyers can collect from or visit, shown at their real location on the map (a maker's home is never shown, only their area). Distance to a maker is the nearest of their area, pickup points and shops.
14. **Directions on our own map.** Each pickup point and shop has "Directions": route line, time, distance, Drive/Walk and turn-by-turn steps on the OpenStreetMap map, plus "Navigate in my phone's map app" (opens the phone's own chooser of map apps). Uses the buyer's location only if they allow it; never stored.
15. **Shown categories.** Every product stays listed and synced, but buyers only see categories that are switched on. For now: body, face and hair care (candles, teas, snacks, gift sets and accessories are listed but hidden).
16. **Featured problem from the weather ("Good for today's weather" / "Suits the season").** The shop home features the problem today's weather in the buyer's town points to (dry air → dry skin and lips; cold nights → dry skin, eczema-prone skin; humid heat → body odour, breakouts; rain → itchy scalp, dandruff; strong sun → dark spots), with a "why you're seeing this" line and picks from several makers. Kenya's seasons are the fallback. **Fair and earned, never paid:** only products with a photo; one product per maker; makers take equal turns in a fixed queue (whoever was just shown waits until everyone else has had a turn; every maker is shown within a few days; new makers simply join the queue, no boost and no long wait); each maker's products also take turns; only in-stock products near the buyer (nearby makers first) or delivering countrywide; at least two makers per featured problem. Renamed "Popular now" only once real Asili searches and order taps feed it.

## Business model
**Buyer promise (shown on the buyer page):** Asili isn't a shop; you buy from the maker, who sets the price and gets paid directly; follow your favourites; every maker is checked and reviews come only from real buyers.

**Maker promise (shown on the artisan page):** your money stays yours (no commission, only the flat fee); your page, your way (only you change it); no website needed; know your numbers; free to leave ("Download my products" anytime; sales records once orders are on Asili).

- **Makers:** flat subscription to list products. Paid extra tier adds the micro-ERP: KRA eTIMS invoices, stock tracking, low-stock alerts, sales summary.
- **Buyers:** free to browse and buy direct. Pay a premium fee for "Get it for me".
- Asili's only income: maker subscriptions, the ERP tier, and the "Get it for me" fee (from which it pays the courier partner). No stock, no consignment, no warehouse.

## Decisions log
| Date | Decision | Why |
|---|---|---|
| 24 Nov 2026 | Availability shown as **Available / Low stock / Ask maker**, not exact counts | Makers sell on WhatsApp and at markets too, so exact counts will be stale; wrong "in stock" breaks trust |
| 24 Nov 2026 | No made-up ratings on auto-listed makers | Follower counts are not reviews; showing them as stars misleads buyers |
| 24 Nov 2026 | Show neighbourhood, not exact maker location | Many makers work from home |
| 24 Nov 2026 | Pro tier built around **KRA eTIMS invoicing** | From the 2026 year of income, all income and expenses need valid eTIMS invoices — a concrete reason to pay |
| 25 Nov 2026 | **List-first results** (2B) are the default; map is behind a List \| Map toggle | Buyers decide on product, photo and price; lists load fast on low-end phones; a sparse map looks empty early on |
| 25 Nov 2026 | Focus on Nairobi density before any other city | Marketplaces live or die on local density |
| 26 Nov 2026 | Makers receive payments directly; orders confirmed by M-Pesa code match, maker's confirmation decides | Holding buyers' money would bring payment-provider regulation and disputes; fake M-Pesa SMS are common |
| 26 Nov 2026 | Pricing: flat listing fee + paid micro-ERP (eTIMS) tier | Simple to explain; eTIMS is a legal need |
| 26 Nov 2026 | Add "Get it for me" multi-maker service at a premium | Convenience sells even when buyers could go direct; second revenue stream |
| 1 Dec 2026 | "Get it for me" fully built but hidden behind an on/off switch | Launch only once buyers and makers trust the platform |
| 2 Dec 2026 | Pickup points & shops; connected makers' products sync from their website (Mugzie's as first test listing) | Matches how makers already sell; keeps listings accurate without double entry |
| 1 Dec 2026 | Wording is **suggested, never forced**; each seller accepts responsibility for their page once at sign-up; calm tone | Sellers own their words (they already sell at markets); Asili stays an aggregator |
| 1 Dec 2026 | Towns outside Nairobi + "delivers countrywide"; new categories (essential oils, face, lips, beard, bath, gift sets) and concerns (stretch marks, chapped lips, razor bumps, body odour) | Learned from the first real maker (Nakuru, countrywide courier) |
| 1 Dec 2026 | Platform disclaimer: Asili claims no cures; products draw on traditional remedies people choose to use; makers agree not to claim cures | Honest positioning and legal protection; shown on buyer page, concern search, disclaimer page, and when makers list |
| 1 Dec 2026 | Problem-first search + AI listing helper, with cosmetic-wording guardrail | Buyers know their problem, not the product; many makers struggle to write listings |
| 1 Dec 2026 | Makers with websites join by connecting their site, with permission; personal storefront + link + QR for every maker | Asili is the one place to find every natural-products maker; the shop link is the maker's link-in-bio and brings their customers onto Asili |
| 26 Nov 2026 | Logo: **leaf in a drop** (for now); palette Forest #1E5B3F, Honey #E8A33D, Turmeric #C9772B, Goat milk #F7F6F1, Soil #17241C | Says "made from nature" across soaps, oils and teas |
| 10 Dec 2026 | **Featured = a problem, picked by the weather, earned not paid.** Photo required, one product per maker, equal turns in a fixed queue, no paid placement; honest label until real popularity data exists | Fairness keeps makers' trust ("no cut, you're in control") and buyers' trust in the picks; featuring a problem matches how buyers search |
| 26 Nov 2026 | **Aggregator only:** no hub, no consignment, no stock. "Get it for me" is partner-run: buyers pay makers directly, a courier partner delivers | Avoid overheads and stock risk; keep the business asset-light |

## Open questions
- **Wording rule:** suggest-only (decided 1 Dec). Lawyer can still review the disclaimer and the seller-responsibility line.
- **Disclaimer:** draft in `docs/disclaimer.md` (short + full + maker agreement); have a lawyer review before launch.
- **Health-claim rules:** confirm with a regulatory adviser (KEBS, Pharmacy and Poisons Board) what cosmetic wording is allowed. Design rule for now: "helps with", never "cures/treats"; serious symptoms → see a doctor.
- Concern list (taxonomy) to seed problem-first search: start with ~30 common concerns, grow from real searches.
- Will makers pay ~KES 1,500/month? Validate with 10–20 makers using the prototype.
- How are maker profiles sourced at launch? (Recommended: manual onboarding + licensed business directories; avoid scraping Instagram/Facebook — Meta terms and Kenya Data Protection Act.)
- How does Vera benefit when Wendy fills her order? Options: free subscription days per covered order, or no reward (Circle activity as a trust signal).
- Paid visibility, if ever: a separate, clearly labelled "Sponsored" slot that never mixes with the earned "Popular now" picks. Not before makers and buyers trust the platform.
- "Get it for me" fee: base fee, per-extra-maker fee, delivery by zone, minimum order.
- Which courier partner(s) for "Get it for me", and how pickups are booked.
- Which licences/certifications (e.g. KEBS) to display, and what the platform requires before listing.

## Known issues in the earlier technical draft
To fix when the real schema is written:
- Search ranking: Pro-tier priority never applies (sort is by exact distance first).
- Search isn't fuzzy: needs `pg_trgm` + synonyms, including Swahili terms.
- Overselling: no stock reservation at checkout; stock deducted only on payment.
- Vendors matched on name-based slug — two makers with the same name merge.
- Missing tables: customers, orders, reviews, subscriptions, opt-outs.
- Circles stored as pairs, with no two-sided approval flow.
