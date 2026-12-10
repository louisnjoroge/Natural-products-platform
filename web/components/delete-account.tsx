"use client";
// "Delete my account and data" (right to deletion): two taps, with a plain warning, no pop-up.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { store, storeMode } from "@/lib/maker-store";

export function DeleteAccount() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (storeMode !== "db") return null;

  if (!asking) {
    return (
      <button type="button" className="btn secondary block" onClick={() => setAsking(true)}>
        Delete my account and data
      </button>
    );
  }
  return (
    <div className="card stack" style={{ gap: 10, borderColor: "var(--out)" }}>
      <strong className="small">Delete your account and data?</strong>
      <p className="small muted" style={{ margin: 0 }}>
        Your shop page, products, pickup points and logins (phone and Google) will be deleted for good. Buyers
        won&apos;t see your shop any more. This can&apos;t be undone. <Link href="/privacy" style={{ color: "var(--forest)" }}>Your privacy</Link>
      </p>
      <button
        type="button"
        className="btn block"
        style={{ background: "var(--out)", color: "#fff" }}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await store.deleteAccount();
            router.push("/?deleted=1");
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Deleting…" : "Yes, delete everything"}
      </button>
      <button type="button" className="btn secondary block" disabled={busy} onClick={() => setAsking(false)}>Keep my account</button>
      {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
    </div>
  );
}
