import Link from "next/link";
import { Logo } from "@/components/ui";

export const metadata = { title: "For makers" };

const PROMISES: [string, string][] = [
  ["Your money stays yours", "Buyers pay your M-Pesa directly. We never touch your sales and never take a commission. You only pay the flat platform fee."],
  ["Your page, your way", "You set your prices, photos and words. Edit, hide or pause anything, anytime. Nobody changes your page but you."],
  ["No website needed", "Your shop page comes with its own link to share on WhatsApp and Instagram. No hosting, no developer, no extra bills."],
  ["Found by the problems you solve", "Buyers often search \"dry, itchy scalp\", not a product name. Asili matches them to what you make."],
  ["Know your numbers", "Every sale in one place, even WhatsApp and market sales. Pro adds KRA eTIMS invoices."],
  ["Free to leave", "Download your products whenever you like (sales records too, once orders are on Asili). Your customers follow you, not us."],
];

export default function Makers() {
  return (
    <main>
      <div style={{ background: "var(--forest)", color: "#fff", padding: "16px 16px 32px" }}>
        <div className="stack" style={{ maxWidth: 480, margin: "0 auto", gap: 16 }}>
          <div className="row between"><Logo light /><Link href="/shop" className="small" style={{ color: "#E4EEE6" }}>For buyers</Link></div>
          <span className="tiny" style={{ color: "#F5CF8E", fontWeight: 600, letterSpacing: 1 }}>FOR ARTISANS &amp; MAKERS</span>
          <h1 className="h1" style={{ fontSize: 34 }}>Get found by buyers near you.</h1>
          <p style={{ color: "#E4EEE6" }}>Your own shop page, shown when people nearby search for what you make. Buyers pay you directly. We never take a cut.</p>
          <Link href="/sell/start" className="btn block" style={{ background: "var(--honey)", color: "var(--soil)" }}>Create your shop page (demo)</Link>
          <span className="small" style={{ color: "#CFE0D3", textAlign: "center" }}>Already on Asili? <Link href="/login?next=/sell" style={{ color: "#fff", fontWeight: 600 }}>Log in</Link></span>
        </div>
      </div>
      <div className="page">
        <h2 className="h2" style={{ fontSize: 24 }}>You&apos;re in control. We just help people find you.</h2>
        <div className="card">
          {PROMISES.map(([t, d], i) => (
            <div key={t} className="stack" style={{ gap: 3, padding: "12px 0", borderBottom: i < PROMISES.length - 1 ? "1px solid var(--line)" : "none" }}>
              <strong>{t}</strong>
              <span className="small muted">{d}</span>
            </div>
          ))}
        </div>
        <h2 className="h2" style={{ fontSize: 24 }}>Simple pricing</h2>
        <div className="card stack"><strong>Listing · KES [PRICE]/mo</strong><span className="small muted">Shop page, local search, social links, Circles.</span></div>
        <div className="card stack" style={{ border: "2px solid var(--forest)" }}><strong>Pro · KES [PRICE]/mo</strong><span className="small muted">Everything in Listing, plus KRA eTIMS invoices, stock tracking and a weekly sales summary.</span></div>
        <p className="small muted" style={{ textAlign: "center" }}>No commission. Every shilling from your sales is yours.</p>
      </div>
    </main>
  );
}
