"use client";
import Link from "next/link";
import { useState } from "react";

const WHERE = ["Instagram", "WhatsApp", "Website", "Market stall", "Shop"];
const MAKES = ["Soaps", "Hair oils", "Body butters", "Teas", "Other"];

export function RecommendForm() {
  const [sent, setSent] = useState(false);
  const [where, setWhere] = useState("Instagram");
  if (sent) {
    return (
      <div className="note green stack">
        <strong>Thank you!</strong>
        <span>We&apos;ll invite them and let you know when they join, so you can follow them.</span>
        <Link href="/shop" style={{ color: "var(--forest)", fontWeight: 600 }}>Back to shopping</Link>
      </div>
    );
  }
  return (
    <form
      className="stack"
      style={{ gap: 14 }}
      onSubmit={(e) => {
        e.preventDefault();
        // Saving to the database (recommendations table) comes with the Supabase connection.
        setSent(true);
      }}
    >
      <label className="field">Maker or brand name<input name="maker_name" required placeholder="e.g. Mama Wanjiku Naturals" /></label>
      <fieldset className="stack" style={{ border: "none", padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Where can we find them?</legend>
        <div className="row wrap">
          {WHERE.map((w) => (
            <button key={w} type="button" className="chip" aria-pressed={where === w} onClick={() => setWhere(w)}
              style={where === w ? { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" } : undefined}>{w}</button>
          ))}
        </div>
      </fieldset>
      <label className="field">Their {where} handle or link<input name="handle" placeholder={where === "Instagram" ? "@handle" : ""} /></label>
      <fieldset className="stack" style={{ border: "none", padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>What do they make?</legend>
        <div className="row wrap">{MAKES.map((m) => <label key={m} className="chip"><input type="checkbox" name="makes" value={m} /> {m}</label>)}</div>
      </fieldset>
      <label className="row small"><input type="checkbox" name="credit_me" defaultChecked /> Tell them it was me who recommended them</label>
      <button className="btn primary block" type="submit">Send recommendation</button>
    </form>
  );
}
