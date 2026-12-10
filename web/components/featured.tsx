// "Popular now" card: the concern today's weather points to, with picks from several makers.
import Link from "next/link";
import type { Featured } from "@/lib/featured";
import { km, priceLabel } from "@/lib/format";

export function FeaturedConcern({ f, areaName }: { f: Featured; areaName: string }) {
  const href = `/search?q=${encodeURIComponent(f.concern.name)}&near=${encodeURIComponent(areaName)}`;
  return (
    <section className="card stack featured" style={{ gap: 10 }} aria-labelledby="featured-title">
      <span className="tiny featured-reason">{f.source === "weather" ? "☀ " : ""}{f.reason}</span>
      <div className="row between" style={{ alignItems: "baseline" }}>
        <h2 id="featured-title" className="h2" style={{ margin: 0 }}>Popular now: {f.concern.name.toLowerCase()}</h2>
        <Link className="tiny" href={href}>See all</Link>
      </div>
      <div className="featured-row">
        {f.picks.map((r) => (
          <Link key={r.product.id} href={`/p/${r.product.id}`} className="featured-item stack" style={{ gap: 4 }}>
            {r.product.imageUrl
              ? <img src={r.product.imageUrl} alt="" loading="lazy" width={140} height={120} style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 12 }} />
              : <div className="thumb" style={{ height: 120, width: "100%", background: `${r.maker.brandColor}22` }} aria-hidden="true" />}
            <strong className="small" style={{ lineHeight: 1.25 }}>{r.product.name}</strong>
            <span className="tiny">{r.maker.businessName} · {r.farButDelivers ? "Delivers" : km(r.distanceKm)}</span>
            <strong className="small">{priceLabel(r.product)}</strong>
          </Link>
        ))}
      </div>
      <p className="tiny" style={{ margin: 0 }}>
        Picked from today&apos;s weather, one product per maker, changing daily. Never paid for.
        {f.source === "weather" && <> Weather: <a href="https://open-meteo.com/" rel="noopener" target="_blank">Open-Meteo</a>.</>}
      </p>
    </section>
  );
}
