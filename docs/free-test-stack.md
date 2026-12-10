# Free test stack (mirrors the commercial version)

_Updated 10 Dec 2026_

Rule: while cash is tight, every part runs on a **free or sandbox version of the same service the commercial version will use**. Going live is a switch or a plan upgrade, not a rebuild.

| Part | Free now (testing) | Shows the commercial version? | At launch | Launch cost |
|---|---|---|---|---|
| Website hosting | Vercel Hobby (free) | Yes, same app | Vercel Pro (Hobby is personal, non-commercial only) | $20/month |
| Database, logins, photos | Supabase Free (500 MB data, 1 GB photos, pauses after 7 idle days) | Yes, same database | Supabase Pro (no pausing, daily backups) — or stay on Free at first, accepting no backups | $25/month (or $0) |
| Keep database awake | Free scheduled ping every 3 days (GitHub Actions) | n/a | Not needed on Pro | $0 |
| Web address | natural-products-platform.vercel.app | Yes | Own domain (e.g. asili.co.ke) | small yearly fee |
| Maker login | Supabase test numbers with fixed codes (no messages sent) | Same login screen and flow | Real codes | per message below |
| Login codes by WhatsApp | Meta test number: real WhatsApp codes to up to 5 phones, no business verification | Yes, exactly | Verified Asili number | ~KSh 0.52 per delivered code |
| SMS backup | Optional: own phone + SIM gateway (small bundle cost) | Partly (sender is a 07xx number) | Registered "ASILI" sender via licensed provider | ~KSh 1 per SMS |
| Google login (makers) | Google Cloud project in testing mode (free, invited test users) | Yes, same button | Publish the consent screen (privacy policy + domain) | $0 |
| Facebook login (makers) | Meta app in development mode (free, app roles/testers only) | Yes, same button | Meta app review, done with the WhatsApp verification | $0 |
| Email codes | Parked (needs a domain + email service) | — | Optional later | free tiers exist |
| Payments | M-Pesa code match, maker confirms | Yes — this *is* the commercial design | Same | $0 |
| Automatic payment check (later) | Safaricom Daraja sandbox (free, no business account) | Yes, simulated payments | Maker's own Till via Daraja production | $0 to Asili |
| Micro-ERP / eTIMS | KRA eTIMS sandbox (sign up with a KRA PIN) | Yes, test invoices | KRA certification (self or third-party integrator) | certification paperwork |
| Website import | Free (reads makers' public product lists) | Yes | Same | $0 |
| Maps | OpenStreetMap (free) | Yes | Same, or a map-tile service if traffic grows | $0 at start |
| Directions | Free OpenStreetMap routing (fair use) | Yes | Paid or self-run routing if volume grows | $0 at start |
| Weather picks | Open-Meteo free (non-commercial) | Yes | Paid plan — or launch on the free season calendar only | $0 option |

**Cheapest honest launch:** about $20/month (Vercel Pro) + domain + pay-per-use login codes, with Supabase Free until there is money for backups; $45/month with Supabase Pro.
