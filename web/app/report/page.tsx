"use client";
// "Report a problem" with a product or maker. Nothing about the buyer is sent: only what they type.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export default function ReportPage() {
  return <Suspense fallback={null}><Report /></Suspense>;
}

function Report() {
  const sp = useSearchParams();
  const maker = sp.get("maker") ?? "";
  const product = sp.get("product") ?? "";
  const name = sp.get("name") ?? "";
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const back = product ? `/p/${encodeURIComponent(product)}` : maker ? `/m/${encodeURIComponent(maker)}` : "/";

  async function send(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!URL_ || !KEY) { setError("Reporting isn't available in this version."); return; }
    setState("sending"); setError("");
    try {
      const res = await fetch(`${URL_}/rest/v1/rpc/report_problem`, {
        method: "POST",
        headers: { apikey: KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_maker_slug: maker, p_product_public_id: product || null, p_reason: reason }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(String(j.message ?? "Couldn't send. Try again in a minute."));
      }
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send. Try again in a minute.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <main className="page stack">
        <h1 className="h1" style={{ fontSize: 24 }}>Thank you</h1>
        <p className="small muted">Asili will look into it. We don&apos;t know who sent this, so we can&apos;t reply.</p>
        <Link href={back} className="btn secondary">Back</Link>
      </main>
    );
  }

  return (
    <main className="page stack">
      <Link href={back} className="tiny">← Back</Link>
      <h1 className="h1" style={{ fontSize: 24 }}>Report a problem</h1>
      {name && <p className="small muted">About: {name}</p>}
      <form className="stack" onSubmit={send}>
        <label className="field">
          What&apos;s wrong?
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={5} maxLength={1000} required minLength={3}
            style={{ height: "auto", padding: 12, lineHeight: 1.45 }}
            placeholder="For example: the WhatsApp number doesn't answer, the price is wrong, or the product isn't what it says" />
        </label>
        <p className="tiny">Only what you type is sent. Please don&apos;t include your name or phone number.</p>
        {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={state === "sending" || reason.trim().length < 3}>
          {state === "sending" ? "Sending" : "Send to Asili"}
        </button>
      </form>
    </main>
  );
}
