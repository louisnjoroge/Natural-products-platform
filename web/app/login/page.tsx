"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DemoBanner } from "@/components/demo";
import { ProviderButtons } from "@/components/login-buttons";
import { Logo } from "@/components/ui";
import { store, storeMode } from "@/lib/maker-store";
import { DEMO_CODE, normalizeKenyanPhone } from "@/lib/rules";
import { safeNext } from "@/lib/safe-next";

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!sentTo) {
    return (
      <>
      <ProviderButtons next={next} />
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={async (e) => {
          e.preventDefault();
          const p = normalizeKenyanPhone(phone);
          if (!p) return setError("Enter a Kenyan mobile number, e.g. 0712 345 678.");
          setError("");
          setBusy(true);
          try {
            await store.sendCode(p);
            setSentTo(p);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field">
          Phone number
          <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" required />
        </label>
        {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Sending…" : "Send me a code"}</button>
        <p className="tiny">No password needed. Your phone number is how you log in. <Link href="/privacy" style={{ color: "var(--forest)" }}>How we use your details</Link> · <Link href="/terms" style={{ color: "var(--forest)" }}>Terms</Link>.</p>
      </form>
      </>
    );
  }

  return (
    <form
      className="stack"
      style={{ gap: 14 }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code.");
        setBusy(true);
        try {
          await store.verifyCode(sentTo, code.trim());
          router.push(next);
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <p className="small">Enter the 6-digit code for <strong>{sentTo}</strong>.</p>
      {storeMode === "db" ? (
        <div className="note green small">Test version: only invited test numbers can log in, and no message is sent. Use the test code Asili gave you.</div>
      ) : (
        <div className="note green small">Test version: no SMS is sent yet. Your code is <strong>{DEMO_CODE}</strong>.</div>
      )}
      <label className="field">
        Code
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required />
      </label>
      {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
      <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      <button className="btn secondary block" type="button" onClick={() => { setSentTo(null); setCode(""); setError(""); }}>Use a different number</button>
    </form>
  );
}

export default function Login() {
  return (
    <main className="page">
      <Logo />
      <h1 className="h1" style={{ fontSize: 26 }}>Log in with your phone</h1>
      <DemoBanner />
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
