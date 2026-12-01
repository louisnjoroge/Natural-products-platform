"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { getCategories, getConcerns } from "@/lib/data";
import { demo, newId } from "@/lib/demo-store";
import { AVAILABILITY_LABEL } from "@/lib/format";
import { findHealthClaims } from "@/lib/rules";
import type { Availability } from "@/lib/types";

const FREE_FROM = ["paraben-free", "sulphate-free", "fragrance-free", "vegan", "palm-oil free"];
const STATES: Availability[] = ["available", "low", "out"];
const on = { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" };

export default function AddProduct() {
  const router = useRouter();
  const { ready, session, shop } = useDemo();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [freeFrom, setFreeFrom] = useState<string[]>([]);
  const [concerns, setConcerns] = useState<string[]>([]);
  const [availability, setAvailability] = useState<Availability>("available");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login?next=/sell/add");
    else if (!shop) router.replace("/sell/start");
    else if (!category) setCategory(shop.makes[0] ?? getCategories()[0].slug);
  }, [ready, session, shop, category, router]);

  if (!ready || !session || !shop) return <main className="page"><p className="muted">Loading…</p></main>;

  const claims = findHealthClaims(`${name} ${description}`);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Add a product</h1>
      <DemoBanner />
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          const kes = Number(price.replace(/[^\d.]/g, ""));
          if (name.trim().length < 2) return setError("Add the product name.");
          if (!kes || kes < 0) return setError("Add a price in KES.");
          if (claims.length) return setError("Please reword: Asili listings say \"helps with\", never \"cures\" or \"treats\".");
          if (!agreed) return setError("Tick the box to confirm your description makes no cure claims.");
          const now = new Date().toISOString();
          demo.addProduct({ id: newId(), name: name.trim(), category, priceKes: kes, description: description.trim(), ingredients: ingredients.trim(), freeFrom, concerns, availability, availabilityConfirmedAt: now, noCureClaimAgreedAt: now });
          router.push("/sell");
        }}
      >
        <label className="field">Product name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rosemary & Clove Hair Oil" required /></label>
        <div className="grid2">
          <label className="field">Price (KES)<input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="850" required /></label>
          <label className="field">
            Category
            <select className="select" style={{ height: 46 }} value={category} onChange={(e) => setCategory(e.target.value)}>
              {getCategories().map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ height: "auto", padding: 12 }} placeholder="What it is and how to use it" />
        </label>
        {claims.length > 0 && (
          <div className="note sand small" role="alert">
            Please avoid &ldquo;{claims.join("”, “")}&rdquo;. Say what it <strong>helps with</strong> instead, e.g. &ldquo;helps with a dry, itchy scalp&rdquo;. Health claims can get listings removed.
          </div>
        )}
        <label className="field">Ingredients<input value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder="Rosemary, clove, castor oil" /></label>
        <fieldset className="stack" style={{ border: "none", margin: 0, padding: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Free from</legend>
          <div className="row wrap">{FREE_FROM.map((f) => <button key={f} type="button" className="chip" aria-pressed={freeFrom.includes(f)} onClick={() => toggle(freeFrom, setFreeFrom, f)} style={freeFrom.includes(f) ? on : undefined}>{f}</button>)}</div>
        </fieldset>
        <fieldset className="stack" style={{ border: "none", margin: 0, padding: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Helps with (buyers searching these will find it)</legend>
          <div className="row wrap">{getConcerns().map((c) => <button key={c.slug} type="button" className="chip" aria-pressed={concerns.includes(c.slug)} onClick={() => toggle(concerns, setConcerns, c.slug)} style={concerns.includes(c.slug) ? on : undefined}>{c.name}</button>)}</div>
        </fieldset>
        <fieldset className="stack" style={{ border: "none", margin: 0, padding: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Availability</legend>
          <div className="row">{STATES.map((s) => <button key={s} type="button" className="chip" aria-pressed={availability === s} onClick={() => setAvailability(s)} style={availability === s ? on : undefined}>{AVAILABILITY_LABEL[s]}</button>)}</div>
        </fieldset>
        <label className="row small" style={{ alignItems: "flex-start" }}>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 3 }} />
          <span>My description doesn&apos;t claim this cures or treats any illness, and the ingredients are listed honestly.</span>
        </label>
        {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        <button className="btn primary block" type="submit">Save product</button>
      </form>
    </main>
  );
}
