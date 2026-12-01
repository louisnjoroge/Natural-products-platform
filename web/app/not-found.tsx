import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page" style={{ textAlign: "center", paddingTop: 64 }}>
      <h1 className="h1">We couldn&apos;t find that</h1>
      <p className="muted">It may have moved, or the maker paused it.</p>
      <Link href="/shop" className="btn primary">Back to shopping</Link>
    </main>
  );
}
