import Link from "next/link";

export const metadata = { title: "Terms of use" };

// Plain-language terms for buyers and makers. Final wording is the lawyer's: keep this true to how
// the app works and update it whenever that changes.

const UPDATED = "10 December 2026";
const list = { margin: 0, paddingLeft: 18, lineHeight: 1.6 } as const;

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="stack" style={{ gap: 6, scrollMarginTop: 16 }}>
      <h2 className="h2">{title}</h2>
      {children}
    </section>
  );
}

export default function Terms() {
  return (
    <main className="page stack" style={{ gap: 18 }}>
      <Link href="/" className="tiny">← Asili</Link>
      <h1 className="h1" style={{ fontSize: 24 }}>Terms of use</h1>
      <p className="tiny">Updated {UPDATED}. This is the test version of Asili.</p>
      <div className="note green small">
        <strong>In short:</strong> Asili helps you find independent makers. You buy from the maker directly. Makers
        own their shop pages and are responsible for their products and what they say about them.
      </div>

      <Section title="What Asili is">
        <ul className="small muted" style={list}>
          <li>Asili is a directory and search service. We don&apos;t make, own, store, sell or deliver any product.</li>
          <li>When you buy, the agreement is between you and the maker. Payment goes straight to the maker; Asili never
            holds your money.</li>
          <li>Featured picks are chosen by the weather or season and take turns fairly. They are never paid for.</li>
        </ul>
      </Section>

      <Section title="For buyers">
        <ul className="small muted" style={list}>
          <li>Prices, photos, descriptions, sizes and stock come from each maker. Confirm the details and the total with
            the maker before you pay.</li>
          <li>&ldquo;Helps with&rdquo; repeats how the maker describes a product. Asili doesn&apos;t claim any product
            cures or treats anything. <Link href="/about-our-products" style={{ color: "var(--forest)" }}>Read more about our products</Link>.</li>
          <li>For a problem with an order (quality, delivery, refund), contact the maker first. If a listing looks wrong
            or unsafe, tell us and we&apos;ll look into it.</li>
        </ul>
      </Section>

      <Section title="For makers">
        <ul className="small muted" style={list}>
          <li><strong>Your page is yours.</strong> You&apos;re responsible for your products, your prices, and everything
            your page says, and for following the rules that apply to what you make and sell.</li>
          <li>Asili may suggest other wording (for example &ldquo;helps with&rdquo; instead of &ldquo;cures&rdquo;).
            Suggestions are optional; the choice is yours.</li>
          <li><strong>Showing your shop:</strong> you allow Asili to show your business name, photos, descriptions,
            prices and pickup points on Asili, in search results and in links people share, for as long as they&apos;re
            on your page. Only add photos and words that are yours or that you have permission to use.</li>
          <li><strong>Connecting your website:</strong> you allow Asili to read your public product list to keep your
            shop up to date. You can disconnect at any time.</li>
          <li><strong>Money:</strong> buyers pay you directly. Asili charges a flat monthly fee for listing (and more for
            Pro) and never takes a commission on your sales. Fees are shown before you&apos;re asked to pay.</li>
          <li><strong>Not allowed:</strong> prescription medicines, products that are illegal to sell in Kenya, fake or
            copied branded goods, and listings that mislead buyers. Asili may hide a listing or pause a shop that
            breaks these terms, and will tell you why.</li>
          <li><strong>Leaving:</strong> you can delete your account and data at any time from your shop page.</li>
          <li>Maker accounts are for people aged 18 or over.</li>
        </ul>
      </Section>

      <Section id="verified" title="What &ldquo;Verified maker&rdquo; means">
        <p className="small muted">
          Asili has checked that the maker is who they say they are (their phone number and business details). It
          doesn&apos;t mean Asili has tested or approved their products. &ldquo;Not yet verified&rdquo; means those
          checks haven&apos;t been done yet.
        </p>
      </Section>

      <Section title="The service">
        <ul className="small muted" style={list}>
          <li>We work to keep Asili running and accurate, but we can&apos;t promise it will always be available or that
            every listing is up to date.</li>
          <li>Your personal details are handled as described in <Link href="/privacy" style={{ color: "var(--forest)" }}>Your privacy</Link>.</li>
          <li>We may update these terms; the date at the top shows the latest version. These terms follow the laws of Kenya.</li>
        </ul>
      </Section>
    </main>
  );
}
