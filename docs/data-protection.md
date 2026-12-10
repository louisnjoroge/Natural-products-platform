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
| Buyers | Location, only if they allow it, only to draw a route | Sent (rounded) to the routing service in Germany via our server; not saved or logged | Directions |
| Everyone | Server logs (address, page) | Vercel, kept about 1 hour on the free plan | Running the site |

## Measures already in place
- **Data minimisation:** buyers need no account; basket stays on the phone; route requests rounded to ~100 m, not saved.
- **Privacy by design:** a maker's home is never shown; only pickup points and shops they add are exact.
- **Access control:** row-level security — each maker sees and changes only their own shop; protected fields
  (status, verification, owner, labels) are set by the database, never by the phone.
- **Security:** only the public key is in the app; no admin key stored anywhere; the website-sync secret is kept only
  as a fingerprint; the login-code step can't be called by visitors; logins are by one-time code (no passwords).
- **Test data:** every maker labelled sample/test/live; test site hidden from search engines; test login numbers
  expire on a set date; test sign-ups to be deleted, never copied to production.

## To do

**Before inviting more real makers or testers**
- [ ] **Privacy notice** page (s.29 duty to notify): who Asili is, what is collected and why, who receives it
      (Supabase, Vercel, Google, routing service; WhatsApp when a buyer sends an order), that it is stored outside
      Kenya (EU), how long it is kept, people's rights, and a contact. Link it from sign-up, login and the footer.
      (Also required by Google before Google login can go public.)
- [ ] **Clear notice/consent at sign-up**, including storage outside Kenya.
- [ ] **Rights requests:** a contact for access/correction/deletion and a "Delete my account and data" option
      (today only "Delete my test shop" exists).
- [ ] **Processor terms:** accept Supabase's and Vercel's data processing agreements (dashboard).
- [ ] **Records:** simple record of processing and of transfers outside Kenya (basis: appropriate safeguards —
      processor agreements, EU-hosted database).
- [ ] **Breach plan (one page):** who decides, notify the Data Commissioner within 72 hours where there is real risk
      of harm, tell affected people, processors to tell Asili quickly.
- [ ] **Retention:** decide how long to keep inactive maker accounts and old products; delete on schedule.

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
