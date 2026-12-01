import Link from "next/link";
import { ResultRow, SearchBox } from "@/components/ui";
import { getArea, getCategories, getCategoryProducts, getMakers, search } from "@/lib/data";
import { distanceKm } from "@/lib/search";
import type { SearchResult } from "@/lib/types";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; near?: string; category?: string }> }) {
  const { q = "", near, category } = await searchParams;
  const area = getArea(near);
  const cat = getCategories().find((c) => c.slug === category);

  let results: SearchResult[] = [];
  let concerns: { name: string; seeDoctorNote: boolean }[] = [];
  if (cat && !q) {
    const makers = new Map(getMakers().map((m) => [m.slug, m]));
    results = getCategoryProducts(cat.slug)
      .filter((p) => p.availability !== "out")
      .map((p) => {
        const maker = makers.get(p.makerSlug)!;
        return { product: p, maker, distanceKm: distanceKm(area.lat, area.lng, maker.lat, maker.lng), score: 0 };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (q.trim()) {
    const out = search(q, area);
    results = out.results;
    concerns = out.concerns;
  }
  const heading = cat && !q ? cat.name : q;
  const doctor = concerns.some((c) => c.seeDoctorNote);

  return (
    <main className="page">
      <div className="row">
        <Link href={`/shop?near=${encodeURIComponent(area.name)}`} aria-label="Back" className="btn secondary" style={{ minHeight: 44, padding: "0 12px" }}>←</Link>
        <div style={{ flex: 1 }}><SearchBox q={q} area={area.name} /></div>
      </div>

      {concerns.length > 0 && (
        <div className="note green">
          Looks like <strong>{concerns.map((c) => c.name.toLowerCase()).join(", ")}</strong>. These are what makers near {area.name} list for it.
        </div>
      )}

      {heading && results.length > 0 && (
        <div className="row between">
          <h1 className="h2">{results.length} {results.length === 1 ? "match" : "matches"} near {area.name}</h1>
          <span className="tiny">Nearest first</span>
        </div>
      )}

      <div className="stack" style={{ gap: 10 }}>
        {results.map((r) => <ResultRow key={r.product.id} r={r} />)}
      </div>

      {heading && results.length === 0 && (
        <div className="stack" style={{ gap: 12, textAlign: "center", padding: "24px 0" }}>
          <h1 className="h2">No makers near you have this yet</h1>
          <p className="muted small">Asili is growing one maker at a time.</p>
          <Link href={`/search?q=${encodeURIComponent(q)}&near=Kilimani`} className="btn secondary block">Search all of Nairobi</Link>
          <Link href="/recommend" className="btn primary block">Know someone who makes it? Recommend them</Link>
        </div>
      )}

      {concerns.length > 0 && (
        <p className="tiny">
          Asili doesn&apos;t claim any product cures or treats anything. Suggestions come from what makers list.
          {doctor ? " This can need medical advice: please see a doctor or pharmacist." : " If it's painful, spreading or lasts weeks, see a doctor."}{" "}
          <Link href="/about-our-products" style={{ color: "var(--forest)", fontWeight: 600 }}>More</Link>
        </p>
      )}
    </main>
  );
}
