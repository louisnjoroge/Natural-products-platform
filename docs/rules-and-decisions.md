# Asili: rules and decisions

_Read this first in every new chat. Short on purpose: the story behind each line is in thinking-log-archive.md._
_Last updated 15 Dec 2026._

## Guiding principle
**Asili is an aggregator.** It helps buyers find makers and their products. No stock, no consignment, no premises,
never holds makers' money. Buyers pay makers directly; the maker's confirmation decides. Asili doesn't own or
distribute any product; its responsibility is the efficiency of the connection.

## Standing rules
- **No other brands named** in the product, screens or docs. Services Asili uses may be named (M-Pesa, WhatsApp,
  Instagram, Facebook, Google login, KRA eTIMS, OpenStreetMap, Open-Meteo, Supabase, Vercel, GitHub).
- **Wording:** suggested, never forced; the seller is responsible for their page; calm tone. Health wording: cosmetic
  only ("helps with"), never cure/treat claims; buyers told to see a doctor for anything serious.
- **Budget Android phones must work.** Light pages, no heavy gates.
- **List view is the default;** the map is behind a toggle (OpenStreetMap).
- **Cash-strapped rule:** use free or sandbox versions of the same services the commercial version will use, so
  launch is a switch, not a rebuild (docs/free-test-stack.md).
- **Test data is labelled** sample (made up) / test (real business testing) / live. Test sign-ups are deleted before
  launch and never copied to production (Kenya Data Protection Act).
- **Lawyer terms** are handled by the owner.

## Security rules
- Only the public publishable key is used in the app; never a secret or master database key anywhere (a check in
  every build fails if one appears).
- The website-sync token lives only in Vercel; the database stores only its fingerprint.
- Keys for outside services (Meta, Google, Turnstile) are pasted by the owner into Supabase or Vercel, never into chat.
- Admin power lives in the database: every admin action checks the caller is an admin and writes to a log nobody can
  change. Admins are set by hand, never from the app.
- Outside skill sets are read before use; nothing from them is installed into the app or run against it.

## Owner decisions
| Topic | Decision |
|---|---|
| Search order | Best match for what the buyer asked; if matches are about equal, nearest maker |
| Shown to buyers | Body, face and hair care only. Hidden shelves: candles, herbal teas, food, wellness & supplements (taken by mouth), gift sets, accessories |
| Featured picks | Driven by the weather in the buyer's town; fair turns; photo required; never paid |
| "Get it for me" | Hidden; only a placeholder until built |
| Login | WhatsApp codes first, SMS backup (not live yet: invited test numbers only). Google login on (testing mode). Facebook later |
| Website makers | We list what they list, resold products included; the maker is responsible for their page |
| New shops | Wait for an admin's approval before buyers see them |
| Admins | Phone 0720 847 545 and Google louisnjoroge@gmail.com. No second login step for the beta; switched on before launch |
| Counting | Anonymous daily counts of searches, maker page visits and WhatsApp order taps; words searched fewer than 5 times never shown |
| Test makers | All seven gave OK to list and to show photos during testing; the live app needs their written agreement |
| Bot checks | Not on the landing page. Invisible check on login codes and the two buyer forms, built together with real login codes |

## How we work
- New big topic → new chat. Start with: "read rules-and-decisions and where-we-left-off; next: <topic>".
- After each change: update where-we-left-off (keep it to half a page) and add one row to the archive.
- Database changes: heads-up message first (approval prompts appear in chat).
