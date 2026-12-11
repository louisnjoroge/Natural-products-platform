"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DemoBanner, MakerLoading, useMakerPage } from "@/components/demo";
import { ProductForm } from "@/components/product-form";
import { store } from "@/lib/maker-store";
import { useReferenceLists } from "@/components/reference-lists";

export default function AddProduct() {
  const router = useRouter();
  const { allowed, session, shop } = useMakerPage("shop", "/sell/add");
  const lists = useReferenceLists();

  if (!allowed || !session || !shop) return <MakerLoading />;

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Add a product</h1>
      <DemoBanner />
      <ProductForm
        defaultCategory={shop.makes[0] ?? lists.categories[0].slug}
        saveLabel="Save product"
        onSave={async (p) => {
          await store.addProduct(p);
          router.push("/sell");
        }}
      />
    </main>
  );
}
