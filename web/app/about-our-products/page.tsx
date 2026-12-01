import Link from "next/link";
import { FEATURES } from "@/lib/features";

export const metadata = { title: "About our products" };

export default function About() {
  return (
    <main className="page">
      <Link href="/shop" className="tiny">← Back to shopping</Link>
      <h1 className="h1" style={{ fontSize: 24 }}>About our products</h1>
      <div className="note green">
        <strong>Asili is a meeting place, not a shop.</strong> We don&apos;t own, make, store or distribute any product
        here. Like a food delivery app connects you to restaurants, our job is to connect you with makers quickly and
        reliably. Makers make, describe, price and sell their own products.
      </div>
      <section className="stack">
        <h2 className="h2">No medical claims</h2>
        <p className="small muted">Asili doesn&apos;t claim that any product cures, treats or prevents any illness. &ldquo;Helps with&rdquo; repeats how the maker describes it and how people commonly use it, not a promise of results.</p>
      </section>
      <section className="stack">
        <h2 className="h2">Traditional knowledge, your choice</h2>
        <p className="small muted">Many products draw on traditional remedies and natural ingredients passed down over generations. Results differ from person to person. You choose whether to use them.</p>
      </section>
      <section className="stack">
        <h2 className="h2">Use with care</h2>
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
          <li>Check the ingredients for anything you&apos;re allergic to.</li>
          <li>Try a little on your skin first.</li>
          <li>Ask a doctor or pharmacist first if you&apos;re pregnant, breastfeeding, on medicine, or buying for a child.</li>
          <li>If a problem is painful, spreading or not improving, see a doctor. Don&apos;t use these in place of medical care.</li>
        </ul>
      </section>
      {FEATURES.getItForMe && (
        <section className="stack">
          <h2 className="h2">Get it for me</h2>
          <p className="small muted">When you use Get it for me, Asili arranges the pickup and an independent courier partner delivers. The products belong to the makers until you buy them.</p>
        </section>
      )}
      <section className="stack" id="report">
        <h2 className="h2">Each maker runs their own page</h2>
        <p className="small muted">Makers write their own descriptions and are responsible for their products and what their page says. Asili may suggest clearer wording, but the words are theirs. See something that worries you? Report it and we&apos;ll take a look.</p>
      </section>
    </main>
  );
}
