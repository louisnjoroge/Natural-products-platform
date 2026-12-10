"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { getAreas, getCategories } from "@/lib/data";
import { store } from "@/lib/maker-store";
import { normalizeKenyanPhone } from "@/lib/rules";

export default function StartShop() {
  const router = useRouter();
  const { ready, session, shop } = useDemo();
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [area, setArea] = useState(getAreas()[0].name);
  const [whatsapp, setWhatsapp] = useState("");
  const [makes, setMakes] = useState<string[]>([]);
  const [website, setWebsite] = useState("");
  const [countrywide, setCountrywide] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login?next=/sell/start");
    else if (shop) router.replace("/sell");
    else if (normalizeKenyanPhone(session.phone)) setWhatsapp(session.phone);
  }, [ready, session, shop, router]);

  if (!ready || !session || shop) return <main className="page"><p className="muted">Loading…</p></main>;

  const toggle = (slug: string) => setMakes((m) => (m.includes(slug) ? m.filter((x) => x !== slug) : [...m, slug]));

  return (
    <main className="page">
      <h1 className="h1" style={{ fontSize: 26 }}>Start your shop</h1>
      <DemoBanner />
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={async (e) => {
          e.preventDefault();
          const wa = normalizeKenyanPhone(whatsapp);
          if (name.trim().length < 2) return setError("Add your business name.");
          if (!wa) return setError("Add a Kenyan WhatsApp number, e.g. 0712 345 678.");
          if (!makes.length) return setError("Choose at least one thing you make.");
          if (!terms || !privacy) return setError("Please tick both boxes at the end to continue.");
          setBusy(true);
          setError("");
          try {
            await store.createShop({ businessName: name.trim(), tagline: tagline.trim(), area, whatsapp: wa, makes, website: website.trim() || undefined, deliversCountrywide: countrywide, termsAcceptedAt: new Date().toISOString() });
            router.push("/sell");
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <label className="field">Business name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vera's Botanicals" required /></label>
        <label className="field">One line about you (optional)<input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Small-batch soaps made in Kilimani" /></label>
        <label className="field">
          Where are you based?
          <select className="select" style={{ height: 46 }} value={area} onChange={(e) => setArea(e.target.value)}>
            {[...new Set(getAreas().map((a) => a.city))].map((city) => (
              <optgroup key={city} label={city}>
                {getAreas().filter((a) => a.city === city).map((a) => <option key={a.name}>{a.name}</option>)}
              </optgroup>
            ))}
          </select>
          <span className="tiny" style={{ fontWeight: 400 }}>Buyers see your area, never your exact address.</span>
        </label>
        <label className="field">WhatsApp number for orders<input type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="0712 345 678" /></label>
        <fieldset className="stack" style={{ border: "none", margin: 0, padding: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>What do you make?</legend>
          <div className="row wrap">
            {getCategories().map((c) => (
              <button key={c.slug} type="button" className="chip" aria-pressed={makes.includes(c.slug)} onClick={() => toggle(c.slug)}
                style={makes.includes(c.slug) ? { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" } : undefined}>{c.name}</button>
            ))}
          </div>
        </fieldset>
        <label className="row small"><input type="checkbox" checked={countrywide} onChange={(e) => setCountrywide(e.target.checked)} /> I deliver countrywide (by courier)</label>
        <label className="field">Your website (optional)<input inputMode="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="www.yourshop.co.ke" /></label>
        <label className="row small" style={{ alignItems: "flex-start" }}>
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} style={{ marginTop: 3 }} />
          <span>
            My shop page is mine: I&apos;m responsible for my products and what my page says. I agree to the{" "}
            <Link href="/terms" target="_blank" style={{ color: "var(--forest)", fontWeight: 600 }}>terms of use</Link>.
          </span>
        </label>
        <label className="row small" style={{ alignItems: "flex-start" }}>
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} style={{ marginTop: 3 }} />
          <span>
            I&apos;m 18 or over and I&apos;ve read <Link href="/privacy" target="_blank" style={{ color: "var(--forest)", fontWeight: 600 }}>how Asili uses my details</Link>,
            including that they&apos;re stored in the European Union. My shop details will be shown to buyers.
          </span>
        </label>
        {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Creating…" : "Create my shop"}</button>
        <p className="tiny">You stay in control: only you can change your page, and buyers pay you directly.</p>
      </form>
    </main>
  );
}
