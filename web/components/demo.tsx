"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { store, storeMode, type MakerProduct, type MakerSession, type MakerShop } from "@/lib/maker-store";

export function DemoBanner() {
  if (storeMode === "local") {
    return (
      <div className="note sand small" role="note">
        <strong>Demo mode.</strong> Your login code is shown on screen and everything is saved only on this phone.
      </div>
    );
  }
  return (
    <div className="note sand small" role="note">
      <strong>Test version.</strong> Your shop is saved and buyers can see it, marked &ldquo;Test listing&rdquo;. Only invited test
      numbers can log in for now; log in with your number on any phone to get back to your shop.
    </div>
  );
}

/** Loads the signed-in maker's account, shop and products. */
export function useDemo() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<MakerSession | null>(null);
  const [shop, setShop] = useState<MakerShop | null>(null);
  const [products, setProducts] = useState<MakerProduct[]>([]);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const s = await store.getSession();
      setSession(s);
      const sh = s ? await store.getShop() : null;
      setShop(sh);
      setProducts(sh ? await store.getProducts() : []);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { ready, session, shop, products, refresh, error };
}

/**
 * The one check every maker page needs. need "shop": logged in with a shop (else to login, or to
 * "start your shop"); need "no-shop": logged in without a shop yet (else to the shop page).
 * `allowed` is true once the page may show; until then show <MakerLoading />.
 */
export function useMakerPage(need: "shop" | "no-shop", here: string) {
  const router = useRouter();
  const d = useDemo();
  const { ready, session, shop } = d;
  const allowed = ready && !!session && (need === "shop" ? !!shop : !shop);
  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace(`/login?next=${encodeURIComponent(here)}`);
    else if (need === "shop" && !shop) router.replace("/sell/start");
    else if (need === "no-shop" && shop) router.replace("/sell");
  }, [ready, session, shop, need, here, router]);
  return { ...d, allowed };
}

export function MakerLoading() {
  return <main className="page"><p className="muted">Loading…</p></main>;
}
