# Data protection (Kenya Data Protection Act, 2019)

_Updated 10 Dec 2026. Not legal advice: have a Kenyan data protection lawyer review before launch._

Asili is the **data controller** for the personal data in the app. Supabase (database, logins), Vercel (hosting),
Google (login) and the routing service are **processors** or outside services that receive some data.

## What personal data Asili holds today

| Who | Data | Where | Why |
|---|---|---|---|
| Makers | Phone number (login, verified by code) | Supabase, Frankfurt (EU) | Log in, one account per maker |
| Makers who use Google | Email and name from Google | Supabase | Log in |
| Makers | Business name, WhatsApp number, area, pickup points / shops they choose to show | Supabase (public on their shop page) | Buyers find and contact them |
| Makers | Approximate map point (area centre, shifted slightly) | Supabase | Distance search without showing a home |
| Buyers | Nothing stored by Asili: no account; basket kept on their own phone | Buyer's phone | Basket, WhatsApp order |
| Buyers | Location, only if they allow it, only to draw a route | Rounded to ~100 m on the phone, then sent to the routing service in Germany via our server; not saved or logged | Directions |
| Recommended makers | Business name, public handle or link, what they make (typed by a buyer; nothing about the buyer kept) | Supabase; readable only by Asili | Inviting the business to join |
| Everyone | Server logs (address, page) | Vercel, kept about 1 hour on the free plan | Running the site |

## Measures already in place
- **Data minimisation:** buyers need no account; basket stays on the phone; route requests rounded to ~100 m on the phone, not saved; fonts served from Asili's own address (no third-party font requests).
- **Privacy by design:** a maker's home is never shown; only pickup points and shops they add are exact.
- **Access control:** row-level security — each maker sees and changes only their own shop; protected fields
  (status, verification, owner, labels) are set by the database, never by the phone.
- **Security:** only the public key is in the app; no admin key stored anywhere; the website-sync secret is kept only
  as a fingerprint; the login-code step can't be called by visitors; logins are by one-time code (no passwords).
- **Test data:** every maker labelled sample/test/live; test site hidden from search engines; test login numbers
  expire on a set date; test sign-ups to be deleted, never copied to production.

## To do

**Before inviting more real makers or testers**
- [x] **Privacy notice** page at `/privacy` (s.29 duty to notify) — draft for lawyer review: who Asili is, what is collected and why, who receives it
      (Supabase, Vercel, Google, routing service; WhatsApp when a buyer sends an order), that it is stored outside
      Kenya (EU), how long it is kept, people's rights, and a contact. Link it from sign-up, login and the footer.
      (Also required by Google before Google login can go public.) Linked from the footer, login and sign-up.
- [x] **Clear notice/consent at sign-up**: second tick box — 18 or over, read the privacy notice, details stored in
      the EU and shown to buyers.
- [x] **"Delete my account and data"** on the shop page (`delete_my_account()`): shop, products, pickup points and
      logins deleted at once. Shops with orders or tax invoices are closed by Asili instead (records kept by law).
- [ ] **Privacy contact:** an email or WhatsApp number for requests — set `NEXT_PUBLIC_PRIVACY_CONTACT` in Vercel;
      the notice shows it automatically.
- [ ] **Processor terms:** accept Supabase's and Vercel's data processing agreements (dashboard).
- [x] **Records** of processing and transfers outside Kenya — below.
- [x] **Breach plan** — below.
- [x] **Retention** — proposed below; confirm with the lawyer.

**Before in-app orders, M-Pesa codes, eTIMS invoices or search "intelligence"**
- [ ] **Data protection impact assessment** (s.31) — buyer names, phones, M-Pesa codes, KRA PINs and locations.
- [ ] Search data: keep **counts only, not tied to a person** — searches like "eczema" can reveal health
      information, which is sensitive data (explicit consent needed, and for transfer outside Kenya, s.49).
- [ ] Marketing messages (WhatsApp promotions): opt-in and an easy opt-out.

**At launch**
- [ ] **ODPC registration:** below KES 5m turnover with fewer than 10 staff is exempt, unless in a listed sector
      (e.g. direct marketing, transport, financial services, hospitality). Asili is likely exempt at first — confirm
      with a lawyer, and re-check if "Get it for me" deliveries or marketing messages start.
- [ ] Production database starts empty; test personal data deleted.

## Record of transfers outside Kenya

| Recipient | Role | Data | Where | Basis (General Regulations, reg. 40) |
|---|---|---|---|---|
| Supabase | Processor: database, logins | All maker data above | Frankfurt, EU | Appropriate safeguards: processor agreement (DPA) + EU data protection law; makers told at sign-up |
| Vercel | Processor: hosting, logs | Pages, short logs; passes data to Supabase | App functions in Frankfurt; global network | Appropriate safeguards: processor agreement (DPA) |
| Google | Separate service the maker chooses | Email, name (Google login only) | Global | The maker's choice to log in with Google; named in the notice |
| Routing service (OpenStreetMap, Germany) | Outside service | Rounded start and end points of a route | Germany | Necessary to give the directions the buyer asked for; not saved by Asili |
| GitHub | Code hosting, scheduled checks | No personal data | Global | — |

**Your step:** accept the data processing agreements in the Supabase and Vercel dashboards and keep a copy here.

## Retention (proposed)

| Data | Kept |
|---|---|
| Maker account, shop, products | Until the maker deletes it, or 12 months after the last login with no activity (warn first) |
| Products removed from a maker's website | Hidden at once; deleted after 6 months |
| Orders, invoices (when built) | As long as tax law requires (KRA records), then deleted |
| Server logs | ~1 hour (free plan); set a short period on paid plans |
| Test version data | Deleted before launch; never copied to production |

## Breach plan (one page)

1. **Spot it:** anyone who suspects personal data was exposed (wrong person saw it, key leaked, database opened)
   tells the owner at once. Processors (Supabase, Vercel) must tell Asili without delay.
2. **Contain it (same day):** change the exposed keys or tokens, switch off the affected feature, keep notes and times.
3. **Assess:** what data, whose, how many people, could it harm them (identity, money, safety, reputation)?
4. **Report:** if there's a real risk of harm, notify the **Office of the Data Protection Commissioner within
   72 hours** of becoming aware (odpc.go.ke), with what happened, the data involved, what was done, and a contact.
   If later than 72 hours, give the reasons.
5. **Tell the people affected** in writing, in plain words, with what they can do (e.g. watch for scam messages).
6. **Learn:** write down what happened and what changed so it doesn't happen again.
