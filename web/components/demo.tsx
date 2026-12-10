"use client";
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
      <strong>Test version.</strong> Your shop is saved and buyers can see it, marked &ldquo;Test listing&rdquo;. The login code is
      shown on screen until SMS codes are switched on. Log in again on this same phone to get back to your shop.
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
