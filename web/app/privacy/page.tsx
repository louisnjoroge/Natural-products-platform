import Link from "next/link";
import { PRIVACY_CONTACT, PRIVACY_UPDATED } from "@/lib/privacy";

export const metadata = { title: "Privacy" };

// Plain-language privacy notice (Kenya Data Protection Act, 2019, s.29). Draft for lawyer review.
// Keep it true to what the app actually does: update it whenever data handling changes.

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="stack" style={{ gap: 6 }}>
      <h2 className="h2">{title}</h2>
      {children}
    </section>
  );
}
const list = { margin: 0, paddingLeft: 18, lineHeight: 1.6 } as const;

export default function Privacy() {
  return (
    <main className="page stack" style={{ gap: 18 }}>
      <Link href="/" className="tiny">← Asili</Link>
      <h1 className="h1" style={{ fontSize: 24 }}>Your privacy</h1>
      <p className="tiny">Updated {PRIVACY_UPDATED}. This is the test version of Asili.</p>
      <div className="note green small">
        <strong>In short:</strong> buyers can use Asili without an account, and we don&apos;t keep buyers&apos; details.
        For makers we keep what&apos;s needed to run their shop page, and nothing is sold or used for adverts.
      </div>

      <Section title="Who we are">
        <p className="small muted">
          Asili is a directory that connects buyers with independent makers of natural products. Asili decides how the
          details below are used (under Kenya&apos;s Data Protection Act, Asili is the &ldquo;data controller&rdquo;).
        </p>
      </Section>

      <Section title="What we collect, and why">
        <p className="small"><strong>Buyers</strong></p>
        <ul className="small muted" style={list}>
          <li>No account, name or phone number is needed to browse or order.</li>
          <li>Your basket is kept on your own phone, not by Asili.</li>
          <li>If you recommend a maker, we keep only what you type about their business (name, public handle or link, what
            they make), to invite them. Nothing about you is kept with it.</li>
          <li>When you send an order, it goes from your WhatsApp straight to the maker. Asili doesn&apos;t see it.</li>
          <li>Your location is used only if you allow it, only to draw a route to a pickup point or shop. It is rounded
            to about 100 metres and is not saved.</li>
        </ul>
        <p className="small"><strong>Makers</strong></p>
        <ul className="small muted" style={list}>
          <li>Your phone number, to log you in with a one-time code. If you log in with Google, your email and name
            from Google.</li>
          <li>Your shop details: business name, WhatsApp number, area, website, products, and the pickup points or shops
            you add. These are shown to buyers, because that is the point of your shop page.</li>
          <li>Your home is never shown. On the map your shop appears at an approximate point in your area.</li>
          <li>If you connect your website, we read your public product list to keep your shop up to date.</li>
        </ul>
        <p className="small"><strong>Everyone</strong></p>
        <ul className="small muted" style={list}>
          <li>To learn what buyers look for, Asili counts per day how often each word is searched, how often each
            maker&apos;s page is visited and how often &ldquo;Order on WhatsApp&rdquo; is tapped for each maker. Only the
            word or the maker and the date are kept, never who, from where or on which phone. Searches that look like a
            phone number or email are not counted, and words searched fewer than 5 times are never shown, even to Asili&apos;s
            team.</li>
          <li>Our hosting keeps short technical records (internet address, page visited) to run the site safely. These
            are kept for about an hour on our current plan.</li>
          <li>Your login and basket are stored on your phone so you stay logged in. We don&apos;t use advertising or
            tracking cookies.</li>
        </ul>
      </Section>

      <Section title="Who else handles it">
        <ul className="small muted" style={list}>
          <li><strong>Supabase</strong> stores Asili&apos;s database and logins, in Frankfurt, Germany.</li>
          <li><strong>Vercel</strong> hosts the website.</li>
          <li><strong>Google</strong>, only if you choose to log in with Google.</li>
          <li><strong>OpenStreetMap</strong> map pictures load on your phone; when you ask for directions, the rounded
            points are sent to a routing service in Germany through our server.</li>
          <li><strong>WhatsApp</strong> carries orders you choose to send, from your phone to the maker.</li>
        </ul>
        <p className="small muted">We don&apos;t sell personal details, and we don&apos;t share them for marketing.</p>
      </Section>

      <Section title="Stored outside Kenya">
        <p className="small muted">
          Our database is in the European Union, which has strong data protection laws, and the services above handle
          data under data protection agreements with us. By creating a shop, you agree to your details being stored
          there.
        </p>
      </Section>

      <Section title="How long we keep it">
        <ul className="small muted" style={list}>
          <li>Maker accounts and shops: until you delete them. You can do this yourself at any time from your shop page.</li>
          <li>Test version: everything entered while testing is deleted before Asili launches, and never copied to the
            launched version.</li>
        </ul>
      </Section>

      <Section title="Your rights">
        <p className="small muted">
          You can ask to see the details we hold about you, correct them, move them, object to how they&apos;re used,
          or have them deleted. Makers can change their shop and delete their whole account themselves (&ldquo;Delete my
          account and data&rdquo; on the shop page).
        </p>
        {PRIVACY_CONTACT
          ? <p className="small">For anything else, contact us: <strong>{PRIVACY_CONTACT}</strong>.</p>
          : <p className="small muted">A contact address for privacy requests will be added here before launch.</p>}
        <p className="small muted">
          If you&apos;re unhappy with how we handle your details, you can complain to the Office of the Data Protection
          Commissioner (odpc.go.ke).
        </p>
      </Section>

      <Section title="If something goes wrong">
        <p className="small muted">
          If personal details are exposed in a way that could harm you, we tell the Data Protection Commissioner within
          72 hours and tell the people affected.
        </p>
      </Section>

      <Section title="Age">
        <p className="small muted">Maker accounts are for people aged 18 or over.</p>
      </Section>
    </main>
  );
}
