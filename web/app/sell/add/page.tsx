"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { ProductForm } from "@/components/product-form";
import { getCategories } from "@/lib/data";
import { store } from "@/lib/maker-store";

export default function AddProduct() {
  const router = useRouter();
  const { ready, session, shop } = useDemo();

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login?next=/sell/add");
    else if (!shop) router.replace("/sell/start");
  }, [ready, session, shop, router]);

  if (!ready || !session || !shop) return <main className="page"><p className="muted">Loading…</p></main>;

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Add a product</h1>
      <DemoBanner />
      <ProductForm
        defaultCategory={shop.makes[0] ?? getCategories()[0].slug}
        saveLabel="Save product"
        onSave={async (p) => {
          await store.addProduct(p);
          router.push("/sell");
        }}
      />
    </main>
  );
}
