# Design audit, 15 Dec 2026 (buyer side)

Method: the general parts of the astryx "is my code good" rubric (app fit and task completion, layout and density,
images and assets, styling consistency, states, narrow and wide screens). Its component rules don't apply: Asili
doesn't use Astryx and its own guidance says not to switch an existing app over. Evidence: the live site on a phone-sized
screen (375 px) and a laptop (1280 px), the home, shop, search, product and maker pages, and a source check.
Not inspected: admin pages (need a login), the maker side, dark mode, a real budget phone on mobile data.

## Rubric

| Area | Result | Evidence |
|---|---|---|
| App fit and task completion | Good | Search → product → "How to buy" → WhatsApp is clear; "You buy directly… Asili never holds your money" sits right at the buy button |
| Layout and density | Needs work | Phone: good (rows for results, two-up grid on maker pages). Laptop: buyer pages stay a ~480 px column with empty margins |
| Images and assets | **Needs work (biggest issue)** | One search page downloaded ~2.5 MB, 2.35 MB of it photos shown as small thumbnails; slowest photo ~22 s; cards sit blank while they load |
| Styling consistency | Needs work | 13 text sizes in the stylesheet, ~170 inline styles across pages, a few raw colours outside the palette (incl. a stray blue) |
| States | Needs work | Weak matches are counted as "30 matches"; "Available" pill on every card; empty photo boxes |
| Content (makers' text) | Needs work | Website descriptions shown as one block with stray symbols ("*", ✔) and ALL-CAPS names |

## Improvements, in order

1. **Small photos for lists.** Ask the maker's site for a thumbnail size (their image services support it) instead of
   the full photo, and show a soft placeholder until it arrives. Likely cuts a search page from ~2.5 MB to well under
   0.5 MB. Biggest win for budget phones and prepaid data.
2. **Honest search results.** When nothing matches all the words (e.g. "baobab oil for babies"), say "No exact match.
   Closest:" instead of "30 matches", and count it as a search that found nothing so the report shows it.
3. **Show stock only when it matters.** Drop the green "Available" pill; show only "Low stock", "Sold out" or "Ask the
   maker". Less noise on every card.
4. **Maker page: products before the map.** The map opens above the products; keep the pickup list and put the map
   behind "See on map", as the list-first rule already says.
5. **Laptop layout.** Search results and maker products in two or three columns on wide screens; keep the phone layout.
6. **Tidy makers' text.** Split descriptions into short paragraphs, remove stray "*" and similar marks, and write
   ALL-CAPS names in normal case ("100ml Bahari Castor Oil"). Keep the maker's words otherwise.
7. **Don't announce plans to buyers.** Remove "In-app ordering with M-Pesa code confirmation is coming next" from
   product pages until it exists.
8. **One type and spacing scale.** Settle on about 6 text sizes and the 4 px spacing steps; move repeated inline styles
   into shared classes. Invisible to buyers today; prevents drift as screens are added.
9. **Small fixes.** The search box hint is cut off on phones ("A product, or what's bothering y…"): shorten to "Product
   or problem, e.g. dry scalp". The maker logo blends into a same-colour banner on maker pages: add a light border.

Done well, keep: the welcome screen, "Start with what's bothering you" chips, the clear "How to buy" box, the
disclaimer under descriptions, maker rows (not cards) in lists, the report link placement.
