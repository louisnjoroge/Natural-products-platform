"use client";
// "Ways to log in" on the maker's shop page: one shop, several ways in (phone, Google, Facebook).
import { useCallback, useEffect, useState } from "react";
import { PROVIDER_LABEL, store, storeMode, type LoginProvider } from "@/lib/maker-store";
import { normalizeKenyanPhone } from "@/lib/rules";

type Methods = { phone: string | null; providers: LoginProvider[]; email: string | null };

export function LoginMethods() {
  const [m, setM] = useState<Methods | null>(null);
  const [options, setOptions] = useState<LoginProvider[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");

  const load = useCallback(async () => {
    try {
      const [methods, opts] = await Promise.all([store.loginMethods(), store.loginOptions()]);
      setM(methods);
      setOptions(opts);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (storeMode === "db") load();
  }, [load]);

  if (storeMode !== "db" || !m) return null;
  const missing = options.filter((p) => !m.providers.includes(p));

  async function connect(p: LoginProvider) {
    setBusy(true);
    setError("");
    try {
      window.location.href = await store.connectProviderUrl(p, "/sell");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="card stack" style={{ gap: 10 }}>
      <strong className="small">Ways to log in</strong>
      <span className="tiny">Any of these opens this same shop.</span>
      <ul className="stack small" style={{ gap: 4, margin: 0, paddingLeft: 18 }}>
        <li>Phone: {m.phone ?? <span className="muted">not added yet</span>}</li>
        {m.providers.map((p) => <li key={p}>{PROVIDER_LABEL[p]}{m.email ? ` (${m.email})` : ""}</li>)}
      </ul>

      {missing.map((p) => (
        <button key={p} className="btn secondary block" disabled={busy} onClick={() => connect(p)}>
          Connect {PROVIDER_LABEL[p]}
        </button>
      ))}

      {!m.phone && !sentTo && (
        <form className="stack" style={{ gap: 8 }} onSubmit={async (e) => {
          e.preventDefault();
          const p = normalizeKenyanPhone(phone);
          if (!p) return setError("Enter a Kenyan mobile number, e.g. 0712 345 678.");
          setBusy(true); setError("");
          try { await store.addPhoneSendCode(p); setSentTo(p); } catch (err) { setError((err as Error).message); }
          setBusy(false);
        }}>
          <label className="field">
            Add your phone number as a login
            <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" />
          </label>
          <button className="btn secondary block" type="submit" disabled={busy}>{busy ? "Sending…" : "Send me a code"}</button>
        </form>
      )}

      {sentTo && (
        <form className="stack" style={{ gap: 8 }} onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setError("");
          try { await store.addPhoneConfirm(sentTo, code.trim()); setSentTo(null); setCode(""); await load(); } catch (err) { setError((err as Error).message); }
          setBusy(false);
        }}>
          <label className="field">
            Code for {sentTo}
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="btn primary block" type="submit" disabled={busy}>{busy ? "Checking…" : "Add phone login"}</button>
        </form>
      )}

      {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
    </div>
  );
}
