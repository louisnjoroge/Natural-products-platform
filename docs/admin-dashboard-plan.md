# Admin dashboard: plan

_Drafted 14 Dec 2026. All seven steps live: 1–4 on 14 Dec, 5–7 on 15 Dec (see "As built" at the end)._

## Is an admin dashboard best practice?

Yes. Every marketplace or directory needs a back office. Today the only way to lock a maker, fix a location or see
what buyers want is for Claude to type database commands, which doesn't scale and leaves no record of who changed what.

Best practice is not "a page with powerful buttons". It is five rules, and the design below follows all of them:

1. **The power lives in the database, not in the page.** Every admin action is one database function that first checks
   "is this person an admin, and did they pass the second login step?" and refuses otherwise. A bug in the page, or
   someone who finds the address, gets nothing.
2. **No master key anywhere.** The dashboard uses the same public key as the rest of the app plus the admin's own
   login. Asili still stores no secret or admin database key (standing rule).
3. **Two steps to log in as admin.** Phone or Google login plus a 6-digit code from an authenticator app on the admin's
   phone (free with Supabase).
4. **Every action is written down.** An append-only log records who did what, when, to which maker or product, what it
   was before and after, and why. Nobody can edit or delete the log, admins included.
5. **Reports count things, never people.** Searches and order taps are counted per day; no names, phone numbers,
   locations or device details are stored with them, and rare search words are hidden so nobody can be picked out.

## Who uses it, where

- One admin for now (the owner), possibly a helper later. Roles: `admin` only. "Helper" (can review but not lock or
  verify) is out of scope until a second person exists.
- **Laptop first, phone too.** Laptop: sidebar on the left, wide tables. Phone: the sidebar becomes a menu, tables
  become cards. The owner often works away from the desk, so locking a maker must be possible from a phone.
- Address: `/admin` inside the same app. Hidden from search engines, not linked from anywhere a buyer or maker sees.

## What an admin can do

### 1. Makers
- List and search all makers. Filter by label (sample / test / live), status (active / paused by Asili / suspended),
  area, synced from a website or not, verified or not.
- **Lock** a maker (suspend): their page, products and pickup points disappear for buyers at once, website sync stops
  for them, and the maker sees a calm note on their shop page with the reason and how to reach Asili. A reason is
  required.
- **Unlock**: everything comes back as it was.
- **Verify / remove verification**: a short checklist first (phone confirmed, business details seen), matching what
  `/terms#verified` promises. The checklist answers are saved in the log.
- **Fix details** Asili is responsible for: label (sample / test / live), area and map pin, shop and pickup points,
  "delivers countrywide", automatic publishing from their website. (Today: Bahari, Organic Cravings, Mahogany and Double
  C need exactly this.)
- **Refresh from website now** and see sync health: last refreshed, products read, last error.
- **Archive a test shop** (hidden everywhere, kept for the record). Permanent deletion stays out of the dashboard; it
  happens only through the go-live clean-up.

### 2. Products
- Search every product across makers. Filter by category, shown / hidden, hidden reason, flagged wording.
- **Hide / unhide a product** with a reason (e.g. a health claim, or something taken by mouth on a shown shelf).
  Hidden by Asili is a new reason, separate from "waiting for the maker's OK" and "the maker hid it", and the website
  sync never overrides it.
- **Move to another category.** Once Asili moves a product, the website sync leaves its category alone (the same way
  it already leaves a maker's own "helps with" alone).
- **Health wording list**: products whose descriptions trip the cure/treat check, so the admin can ask the maker to
  soften them (suggested, never forced).

### 3. Queues (things waiting for a decision)
- **New shops** (only if the owner chooses approval before going live; see decisions).
- **Buyer recommendations** of makers: new → invited → joined or declined, with a link to the maker once they join.
- **Buyer reports** ("something's wrong with this product or maker"): open → reviewing → acted on / dismissed, with a
  note. Needs a small "Report" link on product and maker pages, which doesn't exist yet.
- **Sync problems**: makers whose website hasn't answered for more than a day.

### 4. Settings Asili controls
- Show or hide each category (today's "one switch per category").
- Concerns: add one, add everyday / Swahili / Sheng words buyers use for it, set the "see a doctor" note.
- Areas: add a town or neighbourhood with its map point.
- Feature switches (e.g. "Get it for me", which stays off until it's built).

### 5. Log
- Every admin action, newest first, filterable by maker, product or action. Read-only.

## Reports that are useful

**Supply (from data we already have)**
- Makers by status, label and area; new makers per week.
- Products shown vs hidden, by category and by reason; makers with no photo on most products.
- Sync health over time.

**Demand (needs new counting, privacy-safe)**
- Searches per day and the top search words, **counts only**. Words searched by fewer than 5 people in the period
  are not shown.
- **Searches that found nothing**: the most useful list for deciding which makers to recruit next.
- Concerns people search for most (e.g. dry scalp in the dry months).
- **Order taps per maker and per product**: how often "Order on WhatsApp" was tapped and the basket total sent.
  Asili never sees whether the sale happened, so this is labelled "orders sent", not sales.
- Maker page visits per maker.
- Recommendations received and how many joined.

Each maker could later see their own numbers on My shop. Out of scope for now.

**Privacy check**: searches like "eczema" can reveal health (sensitive under Kenya's Data Protection Act). Counting
them per day with no person attached, plus the "fewer than 5 are hidden" rule, keeps them anonymous. The privacy notice
gets one line saying so before counting starts.

## How it's built (for the record)

Two designs were compared:

- **A. Database functions (chosen).** Each admin action is one database function (`admin_lock_maker`,
  `admin_verify_maker`, …) that checks admin + second login step, makes the change, and writes the log line in the same
  step. Lists come from admin-only database views. The page only calls these.
- **B. Server routes with the database's master key (rejected).** Simpler to write, but it puts the key that bypasses
  every rule into the hosting settings. One leak would expose everything, and it breaks the "no secret key" rule.

Details:
- `is_admin()` lives in the private part of the database and checks both the role on the profile and the second login
  step. Makers already can't change their own role (audit fix 1); the existing check for that stays.
- The first admin is made once, by hand in the database, for the owner's account. There is no "make admin" button.
- New table `admin_log` (append-only). New tables for daily counts (`daily_search_counts`, `daily_order_taps`,
  `daily_page_views`), written by a counting function that accepts only a word, a maker or product id and a date.
- New hidden reason `admin_hidden`, and a "category set by Asili" flag the sync respects.
- Lock reuses the existing `suspended` status, which already hides a maker's products from buyers. The website sync
  already skips suspended makers: it runs without a login and the database only shows it active makers.
- Design follows the unslop rules for dashboards: quiet grey surfaces, Asili green only for the one thing that matters
  on each screen, numbers in one format, no emoji or glow, one main chart per report page.

## Tests (written before the code)

Database checks, the highest and safest place to test:
- A buyer, a maker and an admin **without** the second login step each try every admin function and every admin
  view: all refused.
- An admin with the second step can lock, and the maker's products disappear from the buyer view; unlock brings them
  back unchanged.
- Every admin function writes exactly one log line; nobody can change or delete a log line.
- The website sync doesn't undo an admin hide or category move, and still skips locked makers.
- Counting refuses anything that looks like a phone number or name, and the top-words report hides rare words.

App checks: the reports' "hide rare words" rule and the date grouping.

Tripwire: a check in every build fails if the database master key's name appears anywhere in the app's code.

## About the outside skill sets (security)

Three outside skill sets were used for thinking only: pstack and Matt Pocock's skills (already used for the audit)
and unslop (new). All three were read before use:

- Nothing from them was installed into the app or the repo, and none of their scripts runs against the app or the
  database. No hooks were added.
- No hidden characters or disguised instructions were found. unslop's own helpers only work locally (a page
  screenshot and a video maker); nothing is sent anywhere.
- Parts deliberately not used: a pstack skill that installs remote software with administrator rights, Matt Pocock's
  "wizard" (writes secrets into files and GitHub), and a git hook installer.
- The code that results gets the same checks as everything else, plus the tests above that prove non-admins are
  refused and the tripwire for the master key.

## Build order (each step shippable and checked on the live site)

1. Admin login with second step, `is_admin()`, the log, the empty `/admin` shell, tests that everyone else is refused.
2. Makers: list, lock / unlock, label, location, verify, refresh, archive.
3. Products: search, hide / unhide, move category, health wording list.
4. Queues: recommendations, reports (+ the buyer "Report" link), sync problems.
5. Settings: categories, concerns, areas, feature switches.
6. Supply reports.
7. Demand counting + reports (after the privacy notice line).

## Owner's decisions (14 Dec 2026)

1. **New shops wait for approval.** A shop a maker creates stays off the buyer side until an admin approves it in the
   dashboard. The maker sees "Your shop is waiting for a quick check by Asili". Existing makers stay live.
2. **No second login step for the beta.** Admin login is phone or Google only, and `is_admin()` checks the role alone.
   Before launch the authenticator-app step is switched on (added to the go-live checklist). Until then the admin
   account's phone and Google login are the only protection, so keep them private.
3. **Start counting** searches, order taps and maker page visits now (anonymous daily counts, rare words hidden,
   privacy notice updated first), so the reports have history by the time they're built.
4. **Build steps 1–4 first** (admin login and log, makers, products, queues). Settings and reports come next.

## As built (steps 1–4, 14 Dec 2026)

Live at `/admin`. Where the build differs from the plan above:

- **Archive a test shop** is the same as locking it (with a reason); no separate action.
- **One counts table** (`daily_counts`: day, kind, word or maker, count) instead of three. Nobody reads it directly,
  admins included; only report functions that hide words searched fewer than 5 times.
- **Admin lists** read the tables through admin-only read rules rather than separate views.
- **Buyer reports** go through one checked function (`report_problem`); visitors can't write the table directly.
- **Second login step**: not yet (owner decision); on the go-live checklist.
- Checked: database checks prove makers and visitors are refused every admin action and the log can't be changed;
  the live database functions were compared with the tested ones and match exactly; the security scan shows only
  expected items.

## As built (step 5, 15 Dec 2026)

Live at `/admin/settings`: shelves shown or hidden, concerns (name, buyers' words, "see a doctor" note), areas (add or
correct, with the number of makers in each). Feature switches are listed but "Get it for me" is locked off: it is only
a placeholder, and its on/off lives in the app's settings, not the database. Buyer pages refresh these lists within
about 10 minutes. Duplicate names and map points outside Kenya are refused.

## As built (steps 6–7, 15 Dec 2026)

Live at `/admin/reports`, for the last 7, 30 or 90 days. Demand: searches per day (one chart), top words, words that
found nothing, concerns searched, orders sent and page visits per maker, recommendations joined. Supply: shelves
(listed, seen by buyers, hidden by reason), makers with few photos, new makers per week, websites not read.
Words and concerns searched fewer than 5 times are never returned by the database, so admins can't see them either.
Not counted yet: order taps per product (only per maker), concerns' seasonality (needs months of data).
