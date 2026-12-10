"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { ProductForm } from "@/components/product-form";
import { getCategories } from "@/lib/data";
import type { DemoProduct } from "@/lib/demo-store";
import { store } from "@/lib/maker-store";

export default function EditProduct() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { ready, session, shop } = useDemo();
  const [product, setProduct] = useState<DemoProduct | null | undefined>(undefined);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!session) return router.replace(`/login?next=/sell/edit/${id}`);
    if (!shop) return router.replace("/sell/start");
    store.getProducts().then((ps) => setProduct(ps.find((p) => p.id === id) ?? null), () => setProduct(null));
  }, [ready, session, shop, id, router]);

  if (!ready || !session || !shop || product === undefined) return <main className="page"><p className="muted">Loading…</p></main>;
  if (product === null) {
    return (
      <main className="page">
        <Link href="/sell" className="tiny">← My shop</Link>
        <p className="small">This product isn&apos;t in your shop.</p>
      </main>
    );
  }

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Edit product</h1>
      <DemoBanner />
      <ProductForm
        initial={product}
        defaultCategory={shop.makes[0] ?? getCategories()[0].slug}
        saveLabel="Save changes"
        onSave={async (p) => {
          await store.updateProduct(p);
          router.push("/sell");
        }}
      />

      {!removing ? (
        <button type="button" className="btn secondary block" onClick={() => setRemoving(true)}>Remove this product</button>
      ) : (
        <div className="card stack" style={{ gap: 10, borderColor: "var(--out)" }}>
          <strong className="small">Remove &ldquo;{product.name}&rdquo; from your shop?</strong>
          <p className="small muted" style={{ margin: 0 }}>Buyers won&apos;t see it any more. If it&apos;s only out of stock for now, set it to &ldquo;Sold out&rdquo; instead.</p>
          <button type="button" className="btn block" style={{ background: "var(--out)", color: "#fff" }} disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await store.removeProduct(product.id);
                router.push("/sell");
              } catch (e) {
                setError((e as Error).message);
                setBusy(false);
              }
            }}>
            {busy ? "Removing…" : "Yes, remove it"}
          </button>
          <button type="button" className="btn secondary block" disabled={busy} onClick={() => setRemoving(false)}>Keep it</button>
          {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
        </div>
      )}
    </main>
  );
}
