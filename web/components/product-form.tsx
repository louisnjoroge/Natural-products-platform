"use client";
// The product form, shared by "Add a product" and "Edit product".
import { useState } from "react";
import { getCategories, getConcerns } from "@/lib/data";
import { newId, type DemoProduct } from "@/lib/demo-store";
import { AVAILABILITY_LABEL } from "@/lib/format";
import { findHealthClaims, suggestWording } from "@/lib/rules";
import { parseKes } from "@/lib/price";
import { buildSizePrices, MAX_SIZES, type SizeRow } from "@/lib/sizes";
import type { Availability } from "@/lib/types";

const FREE_FROM = ["paraben-free", "sulphate-free", "fragrance-free", "vegan", "palm-oil free"];
const STATES: Availability[] = ["available", "low", "out"];
const on = { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" };

/** Database wording never reaches the maker. */
function friendlySaveError(err: unknown): string {
  const m = (err as Error)?.message ?? "";
  if (/log in/i.test(m)) return m;
  if (/^(database|\d{3}\b)|violates|numeric|overflow|syntax|PGRST|duplicate key/i.test(m)) return "Couldn't save just now. Please check the details and try again.";
  return m || "Couldn't save just now. Please try again.";
}

export function ProductForm({ initial, defaultCategory, saveLabel, onSave }: {
  initial?: DemoProduct;
  defaultCategory: string;
  saveLabel: string;
  onSave: (p: DemoProduct) => Promise<void>;
}) {
  const sized = (initial?.sizePrices?.length ?? 0) > 1;
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial && !sized ? String(initial.priceKes) : "");
  const [category, setCategory] = useState(initial?.category || defaultCategory);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [ingredients, setIngredients] = useState(initial?.ingredients ?? "");
  const [freeFrom, setFreeFrom] = useState<string[]>(initial?.freeFrom ?? []);
  const [concerns, setConcerns] = useState<string[]>(initial?.concerns ?? []);
  const [availability, setAvailability] = useState<Availability>(initial?.availability ?? "available");
  const [hasSizes, setHasSizes] = useState(sized);
  const [sizeRows, setSizeRows] = useState<SizeRow[]>(
    sized ? initial!.sizePrices!.map((s) => ({ label: s.label, price: String(s.priceKes), inStock: s.inStock })) : [{ label: "", price: "" }, { label: "", price: "" }],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const claims = findHealthClaims(description);
  const concernNames = getConcerns().filter((c) => concerns.includes(c.slug)).map((c) => c.name);
  const suggestion = claims.length ? suggestWording(description, concernNames) : "";
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (name.trim().length < 2) return setError("Add the product name.");
          let pricing: { priceKes: number; priceMaxKes?: number; sizes?: string[]; sizePrices?: { label: string; priceKes: number; inStock?: boolean }[] };
          if (hasSizes) {
            const r = buildSizePrices(sizeRows);
            if (!r.ok) return setError(r.error);
            pricing = { priceKes: r.priceKes, priceMaxKes: r.priceMaxKes, sizes: r.sizes, sizePrices: r.sizePrices };
          } else {
            const p = parseKes(price);
            if (!p.ok) return setError(p.error);
            const kes = p.kes;
            const one = initial?.sizePrices?.length === 1 ? initial.sizePrices[0] : undefined;
            // Sizes read from a website without their own prices stay as they were.
            const keep = initial && !initial.sizePrices?.length && initial.sizes?.length;
            pricing = one
              ? { priceKes: kes, sizes: [one.label], sizePrices: [{ ...one, priceKes: kes }] } // a single named size keeps its name and stock
              : keep
                ? { priceKes: kes, priceMaxKes: initial!.priceMaxKes && initial!.priceMaxKes > kes ? initial!.priceMaxKes : undefined, sizes: initial!.sizes }
                : { priceKes: kes };
          }
          const now = new Date().toISOString();
          setBusy(true);
          setError("");
          try {
            await onSave({
              ...(initial ?? { id: newId(), source: "manual" as const }),
              name: name.trim(), category, priceKes: pricing.priceKes, priceMaxKes: pricing.priceMaxKes,
              sizes: pricing.sizes, sizePrices: pricing.sizePrices,
              description: description.trim(), ingredients: ingredients.trim(), freeFrom, concerns, availability,
              availabilityConfirmedAt: now,
            });
          } catch (err) {
            setError(friendlySaveError(err));
            setBusy(false);
          }
        }}
      >
        <label className="field">Product name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rosemary & Clove Hair Oil" required /></label>
        <label className="field">
          Category
          <select className="select" style={{ height: 46 }} value={category} onChange={(e) => setCategory(e.target.value)}>
            {getCategories().map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <fieldset className="stack" style={{ border: "none", margin: 0, padding: 0, gap: 8 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Price</legend>
          <div className="row">
            <button type="button" className="chip" aria-pressed={!hasSizes} onClick={() => setHasSizes(false)} style={!hasSizes ? on : undefined}>One size</button>
            <button type="button" className="chip" aria-pressed={hasSizes} onClick={() => setHasSizes(true)} style={hasSizes ? on : undefined}>Different sizes</button>
          </div>
          {!hasSizes && (
            <label className="field">Price (KES)<input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="850" /></label>
          )}
          {hasSizes && (
            <div className="stack" style={{ gap: 8 }}>
              <span className="tiny">Each size with its own price. Buyers pick a size and see the exact total.</span>
              {sizeRows.map((row, i) => (
                <div key={i} className="row" style={{ gap: 8, alignItems: "flex-end" }}>
                  <label className="field" style={{ flex: 1 }}>
                    Size
                    <input value={row.label} onChange={(e) => setSizeRows(sizeRows.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)))} placeholder={i === 0 ? "15ml" : i === 1 ? "30ml" : "100ml"} />
                  </label>
                  <label className="field" style={{ flex: 1 }}>
                    Price (KES)
                    <input inputMode="numeric" value={row.price} onChange={(e) => setSizeRows(sizeRows.map((r, j) => (j === i ? { ...r, price: e.target.value } : r)))} placeholder={i === 0 ? "1000" : i === 1 ? "1800" : ""} />
                  </label>
                  {sizeRows.length > 2 && (
                    <button type="button" className="btn secondary" aria-label={`Remove size ${i + 1}`} style={{ minHeight: 46, padding: "0 12px" }} onClick={() => setSizeRows(sizeRows.filter((_, j) => j !== i))}>✕</button>
                  )}
                </div>
              ))}
              {sizeRows.length < MAX_SIZES && (
                <button type="button" className="btn secondary" style={{ alignSelf: "flex-start", minHeight: 36 }} onClick={() => setSizeRows([...sizeRows, { label: "", price: "" }])}>+ Add another size</button>
              )}
            </div>
          )}
        </fieldset>
        <label className="field">
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ height: "auto", padding: 12 }} placeholder="What it is and how to use it" />
        </label>
        {claims.length > 0 && (
          <div className="note green small stack" style={{ gap: 6 }}>
            <span>Tip: buyers often trust &ldquo;helps with&rdquo; more than words like &ldquo;{claims[0]}&rdquo;. Want to use this instead? It&apos;s your call.</span>
            {suggestion && <em>&ldquo;{suggestion}&rdquo;</em>}
            {suggestion && <button type="button" className="btn secondary" style={{ minHeight: 36, alignSelf: "flex-start" }} onClick={() => setDescription(suggestion)}>Use this wording</button>}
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
        {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Saving…" : saveLabel}</button>
      </form>
  );
}
