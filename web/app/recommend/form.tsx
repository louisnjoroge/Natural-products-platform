"use client";
import Link from "next/link";
import { useState } from "react";
import { clip } from "@/lib/text";

const WHERE: { label: string; value: string }[] = [
  { label: "Instagram", value: "instagram" }, { label: "WhatsApp", value: "whatsapp" }, { label: "Website", value: "website" },
  { label: "Market stall", value: "market_stall" }, { label: "Shop", value: "shop" },
];
const MAKES = ["Soaps", "Hair oils", "Body butters", "Teas", "Other"];
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Saves the recommendation for Asili to follow up. No account needed; nothing about the buyer is kept. */
async function saveRecommendation(r: { maker_name: string; where_found: string; handle_or_link: string | null; makes: string[] }) {
  if (!URL_ || !KEY) return; // local demo without a database
  const res = await fetch(`${URL_}/rest/v1/recommendations`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...r, credit_me: false }),
  });
  if (!res.ok) throw new Error(String(res.status));
}

export function RecommendForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [where, setWhere] = useState("instagram");
  const whereLabel = WHERE.find((w) => w.value === where)?.label ?? "";
  if (sent) {
    return (
      <div className="note green stack">
        <strong>Thank you!</strong>
        <span>We&apos;ll try to reach them and invite them to Asili. Joining is their choice. If they join, you&apos;ll find them in search.</span>
        <Link href="/shop" style={{ color: "var(--forest)", fontWeight: 600 }}>Back to shopping</Link>
      </div>
    );
  }
  return (
    <form
      className="stack"
      style={{ gap: 14 }}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const name = clip(String(f.get("maker_name") ?? "").trim(), 120);
        if (name.length < 2) return setError("Add the maker's or brand's name.");
        setBusy(true);
        setError("");
        try {
          await saveRecommendation({
            maker_name: name,
            where_found: where,
            handle_or_link: clip(String(f.get("handle") ?? "").trim(), 200) || null,
            makes: f.getAll("makes").map(String).filter((m) => MAKES.includes(m)),
          });
          setSent(true);
        } catch {
          setError("Couldn't send just now. Please try again in a minute.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">Maker or brand name<input name="maker_name" required maxLength={120} placeholder="e.g. Mama Wanjiku Naturals" /></label>
      <fieldset className="stack" style={{ border: "none", padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Where can we find them?</legend>
        <div className="row wrap">
          {WHERE.map((w) => (
            <button key={w.value} type="button" className="chip" aria-pressed={where === w.value} onClick={() => setWhere(w.value)}
              style={where === w.value ? { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" } : undefined}>{w.label}</button>
          ))}
        </div>
      </fieldset>
      <label className="field">Their {whereLabel} business handle or link<input name="handle" maxLength={200} placeholder={where === "instagram" ? "@handle" : ""} /></label>
      <fieldset className="stack" style={{ border: "none", padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>What do they make?</legend>
        <div className="row wrap">{MAKES.map((m) => <label key={m} className="chip"><input type="checkbox" name="makes" value={m} /> {m}</label>)}</div>
      </fieldset>
      <p className="tiny muted">Please share only a business&apos;s public name and handle, not someone&apos;s private number. We don&apos;t keep anything about you.</p>
      {error && <p className="small" role="alert" style={{ color: "var(--soil)" }}>{error}</p>}
      <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Sending…" : "Send recommendation"}</button>
    </form>
  );
}
