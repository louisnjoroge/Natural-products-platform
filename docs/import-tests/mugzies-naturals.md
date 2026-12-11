# Website import test: Mugzie's Naturals

_Test run 1 Dec 2026. Read-only: nothing was published or changed on the maker's site._
_Before anything goes live on Asili, the maker must give consent and approve each product._

## Result: import works

- **Site type:** a common online-shop builder. Its standard public product list (`/wp-json/wc/store/v1/products`) returns the full catalogue in one read.
- **Products found:** about 47 (including gift hampers and size variants).
- **What comes through cleanly:** names, prices (including size ranges and sale prices), in-stock / out-of-stock, categories, full descriptions with ingredients, product links.
- **Maker details on the site:** Nakuru County; WhatsApp +254 722 283 289; Instagram / Facebook @mugziesnaturals; delivers countrywide by courier.

## What the import would do automatically

| Site field | Asili field |
|---|---|
| In stock / out of stock | Available / Out (maker can change to Low) |
| Size variants (e.g. 212ml–720ml) | Price shown as "from KES X" with sizes listed |
| Sale price | Current price; "was" price kept |
| Categories (hair, body, face, essential oils, lips, beard, bath, gift hampers) | Asili categories: Hair care, Butters & creams, Oils, Soaps … (new needed: Lips, Beard, Bath, Gift sets) |
| Description | Description (after the wording check below) |
| Ingredients in the description | Ingredients field |
| Product link | "Buy on their site" link |

## What needs the maker's review

### 1. Wording check: most descriptions use health claims
Many listings say things Asili's rule doesn't allow ("helps with", never "cures/treats/heals/prevents"). The import would **flag these, suggest a rewording, and wait for the maker's approval**. Asili never changes the maker's own website.

| Product | Claim on the site | Suggested Asili wording |
|---|---|---|
| Beard Bloom Elixir / Beard Butter | heals microcuts; awakens dormant follicles | Helps with razor irritation and beard dryness |
| Beeswax lip balms | heals dry, cracked lips; for eczema | Helps with dry, cracked lips |
| Extra Rich Whipped Shea Butter | repair for eczema-prone skin, psoriasis, diaper rash | Helps with very dry, flaky skin |
| Stretchmark Cream / Tummy Butter (all sizes) | prevents and fades stretch marks and scars | Rich butter for skin during and after pregnancy |
| Lemongrass essential oil | supports blood pressure and blood sugar | Fresh scent; helps with stress & sleep (remove BP/blood-sugar claims) |
| Clove essential oil | toothache, headaches, acne | Helps with razor bumps (diluted); remove toothache/headache |
| Frankincense essential oil | wound care, joint pain, anti-ageing | Calming scent for skin and hair care (remove wound/joint claims) |
| Carrot seed / pink pepper / tea tree / lavender oils | anti-inflammatory, antimicrobial, antifungal, sun protection, hair growth | Keep use instructions and dilution caution; describe scent and use; drop medical words |
| Rose & Bentonite face mask | boosts collagen, firms sagging skin | Clay mask for oily and mature skin |
| Rose water | acne treatment | Toner and face spritz |
| Black soap | for acne, eczema | Gentle soap for oily skin |

**Lesson:** established makers' copy routinely uses claims. The flag-and-suggest step must be quick and friendly, or makers will drop off.

### 2. Concern matching (how buyers would find these products)
| Product | Suggested "helps with" |
|---|---|
| Glow-Getter Scalp & Edges Elixir | Thinning edges · Dry, itchy scalp · Slow hair growth |
| Hair Butter (protein-free), Shea Hair Butter | Dry, itchy scalp · Sensitive skin |
| Curl-Quench Afro Cream | Hair breakage (dry, curly hair) |
| Oatmeal Soothe Cream / Lotion | Very dry skin · Sensitive skin |
| Extra Rich / OG Whipped Shea Butter | Very dry skin |
| Avocado Face Nectar | Dark spots |
| Eucalyptus / tea tree oils | Dandruff · Dry, itchy scalp |
| Lavender oil, bath salts | Stress & sleep |

**New concerns to add to the list:** stretch marks · chapped lips · razor bumps / beard care · body odour.

### 3. Location
The maker is in **Nakuru County** and delivers countrywide. Asili's areas are Nairobi-only today. Needed:
- add towns outside Nairobi (Nakuru first);
- a **"Delivers countrywide"** badge, so makers far away still appear for buyers who are happy to wait for a courier.

### 4. Two out of stock
Traditional African black soap (small and large) are out of stock on the site; they'd import as **Out** and stay hidden from search.

## Next steps
1. Confirm the maker's consent to list on Asili (and to use their product photos).
2. Build the real importer for this type of shop site (this test shows the data is all there).
3. Add the new categories, concerns and towns above.
