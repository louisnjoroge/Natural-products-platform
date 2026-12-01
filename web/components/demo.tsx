"use client";
import { useEffect, useState } from "react";
import { demo, type DemoProduct, type DemoSession, type DemoShop } from "@/lib/demo-store";

export function DemoBanner() {
  return (
    <div className="note sand small" role="note">
      <strong>Demo mode.</strong> Your login code is shown on screen and everything is saved only on this phone. Real
      accounts and SMS codes come when the database is connected.
    </div>
  );
}

/** Reads demo data after the page loads (it lives in this phone's browser). */
export function useDemo() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<DemoSession | null>(null);
  const [shop, setShop] = useState<DemoShop | null>(null);
  const [products, setProducts] = useState<DemoProduct[]>([]);
  const refresh = () => {
    setSession(demo.getSession());
    setShop(demo.getShop());
    setProducts(demo.getProducts());
    setReady(true);
  };
  useEffect(refresh, []);
  return { ready, session, shop, products, refresh };
}
