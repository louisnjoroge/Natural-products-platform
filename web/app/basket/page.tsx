import Link from "next/link";
import { BasketView } from "@/components/basket";

export const metadata = { title: "Basket" };

export default function BasketPage() {
  return (
    <main className="page">
      <Link href="/shop" className="tiny">← Keep shopping</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Your basket</h1>
      <BasketView />
    </main>
  );
}
