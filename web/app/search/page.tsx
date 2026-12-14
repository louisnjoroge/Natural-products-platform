import Link from "next/link";
import { after } from "next/server";
import { countEvent } from "@/lib/counts";
import { ResultsMap, type MapPin } from "@/components/results-map";
import { ResultRow, SearchBox } from "@/components/ui";
import { getAllMakers, getCategoryProducts, search, getLiveShownCategories } from "@/lib/catalog";
import { getArea } from "@/lib/data";
import { km, priceLabel, originSuffix } from "@/lib/format";
import { makerDistance } from "@/lib/search";
import type { SearchResult } from "@/lib/types";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; near?: string; category?: string; view?: string }> }) {
  const { q = "", near, category, view } = await searchParams;
  const isMap = view === "map";
  const area = getArea(near);
  const cat = (await getLiveShownCategories()).find((c) => c.slug === category);

  let results: SearchResult[] = [];
  let concerns: { name: string; seeDoctorNote: boolean }[] = [];
  if (cat && !q) {
    const makers = new Map((await getAllMakers()).map((m) => [m.slug, m]));
    results = (await getCategoryProducts(cat.slug))
      .filter((p) => p.availability !== "out")
      .map((p) => {
        const maker = makers.get(p.makerSlug)!;
        const { km: d, via } = makerDistance(maker, area.lat, area.lng);
        return { product: p, maker, distanceKm: d, via, farButDelivers: d > 15, score: 0 };
      })
      .filter((r) => !r.farButDelivers || r.maker.deliversCountrywide)
      .sort((a, b) => Number(!!a.farButDelivers) - Number(!!b.farButDelivers) || a.distanceKm - b.distanceKm);
  } else if (q.trim()) {
    const out = await search(q, area);
    results = out.results;
    concerns = out.concerns;
    const found = results.length > 0;
    after(async () => {
      await countEvent("search", q);
      if (!found) await countEvent("search_empty", q);
    });
  }
  const heading = cat && !q ? cat.name : q;

  // Link to the same search in list or map view
  const viewHref = (v: "list" | "map") => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    sp.set("near", area.name);
    if (v === "map") sp.set("view", "map");
    return `/search?${sp.toString()}`;
  };

  // Map pins: products when searching, otherwise every maker near the area.
  const nearby = results.filter((r) => !r.farButDelivers);
  const farAway = results.filter((r) => r.farButDelivers);
  const makersNearby = !heading
    ? (await getAllMakers())
        .map((m) => ({ m, d: makerDistance(m, area.lat, area.lng).km }))
        .filter(({ d }) => d <= 15)
        .sort((a, b) => a.d - b.d)
    : [];
  const pins: MapPin[] = heading
    ? nearby.map((r) => ({ id: r.product.id, lat: r.via?.lat ?? r.maker.lat, lng: r.via?.lng ?? r.maker.lng, label: priceLabel(r.product).replace("from ", ""), title: `${r.product.name} · ${r.maker.businessName}`, href: `/p/${r.product.id}` }))
    : makersNearby.flatMap(({ m }) => [
        { id: m.slug, lat: m.lat, lng: m.lng, label: m.businessName, title: `${m.businessName} · ${m.area}`, href: `/m/${m.slug}` },
        ...(m.locations ?? []).map((l, i) => ({ id: `${m.slug}-loc-${i}`, lat: l.lat, lng: l.lng, label: `${l.kind === "shop" ? "Shop" : "Pickup"} · ${m.businessName}`, title: `${l.name} · ${l.address}`, href: `/m/${m.slug}` })),
      ]);
  const doctor = concerns.some((c) => c.seeDoctorNote);

  return (
    <main className="page">
      <div className="row">
        <Link href={`/shop?near=${encodeURIComponent(area.name)}`} aria-label="Back" className="btn secondary" style={{ minHeight: 44, padding: "0 12px" }}>←</Link>
        <div style={{ flex: 1 }}><SearchBox q={q} area={area.name} /></div>
      </div>

      <div className="row between">
        <span className="tiny">Near {area.name}</span>
        <nav className="toggle" aria-label="View">
          <Link href={viewHref("list")} aria-current={!isMap}>List</Link>
          <Link href={viewHref("map")} aria-current={isMap}>Map</Link>
        </nav>
      </div>

      {isMap && (
        <div className="stack" style={{ gap: 8 }}>
          <ResultsMap center={{ lat: area.lat, lng: area.lng }} pins={pins} />
          <p className="tiny">Pins show each maker&apos;s area, not their address.{!heading ? ` ${makersNearby.length} makers within 15 km.` : ""}</p>
          {!heading && makersNearby.map(({ m, d }) => (
            <Link key={m.slug} href={`/m/${m.slug}`} className="card row between">
              <strong className="small">{m.businessName}{originSuffix(m)}</strong>
              <span className="tiny">{m.area} · {km(d)}</span>
            </Link>
          ))}
        </div>
      )}

      {concerns.length > 0 && (
        <div className="note green">
          Looks like <strong>{concerns.map((c) => c.name.toLowerCase()).join(", ")}</strong>. These are what makers near {area.name} list for it.
        </div>
      )}

      {heading && results.length > 0 && (
        <div className="row between">
          <h1 className="h2">{results.length} {results.length === 1 ? "match" : "matches"} near {area.name}</h1>
          <span className="tiny">Best match first, then nearest</span>
        </div>
      )}

      <div className="stack" style={{ gap: 10 }}>
        {(isMap ? nearby : results).map((r) => <ResultRow key={r.product.id} r={r} />)}
        {isMap && farAway.length > 0 && (
          <>
            <h2 className="h2" style={{ fontSize: 16 }}>Further away · delivers countrywide</h2>
            {farAway.map((r) => <ResultRow key={r.product.id} r={r} />)}
          </>
        )}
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
