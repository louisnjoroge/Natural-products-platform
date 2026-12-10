"use client";
import { useEffect, useState } from "react";
import { PROVIDER_LABEL, store, type LoginProvider } from "@/lib/maker-store";

/** "Continue with Google / Facebook" — only shown once switched on in Supabase. */
export function ProviderButtons({ next }: { next: string }) {
  const [options, setOptions] = useState<LoginProvider[]>([]);
  useEffect(() => {
    store.loginOptions().then(setOptions);
  }, []);
  if (!options.length) return null;
  return (
    <div className="stack" style={{ gap: 10 }}>
      {options.map((p) => (
        <a key={p} className="btn secondary block" href={store.providerLoginUrl(p, next)}>
          Continue with {PROVIDER_LABEL[p]}
        </a>
      ))}
      <p className="tiny" style={{ textAlign: "center" }}>or use your phone number</p>
    </div>
  );
}
