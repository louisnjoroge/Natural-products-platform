"use client";
// Where Google/Facebook send makers back after logging in (or after connecting a login to their shop).
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "@/components/ui";
import { store } from "@/lib/maker-store";
import { safeNext } from "@/lib/safe-next";

function Finish() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [error, setError] = useState("");

  useEffect(() => {
    const hash = window.location.hash;
    const done = () => router.replace(next);
    // Connecting a login to an existing account may come back without new tokens: nothing to save.
    if (!/access_token|error/.test(hash)) return done();
    store.finishProviderLogin(hash).then(done, (e) => setError((e as Error).message));
  }, [next, router]);

  if (!error) return <p className="muted">Logging you in…</p>;
  return (
    <div className="stack" style={{ gap: 14 }}>
      <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>
      <a className="btn primary block" href="/login">Back to log in</a>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <main className="page">
      <Logo />
      <Suspense>
        <Finish />
      </Suspense>
    </main>
  );
}
