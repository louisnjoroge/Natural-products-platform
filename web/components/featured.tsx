// Featured problem card: "Good for today's weather" (from the weather) or "Suits the season"
// (season calendar). Becomes "Popular now" only once real Asili search data feeds it.
import Link from "next/link";
import type { Featured } from "@/lib/featured";
import { km, photoUrl, priceLabel, originSuffix } from "@/lib/format";

export function FeaturedConcern({ f, areaName }: { f: Featured; areaName: string }) {
  const href = `/search?q=${encodeURIComponent(f.concern.name)}&near=${encodeURIComponent(areaName)}`;
  return (
    <section className="card stack featured" style={{ gap: 10 }} aria-labelledby="featured-title">
      <span className="tiny featured-reason">{f.source === "weather" ? "☀ " : ""}{f.reason}</span>
      <div className="row between" style={{ alignItems: "baseline" }}>
        <h2 id="featured-title" className="h2" style={{ margin: 0 }}>
          <span className="tiny muted" style={{ display: "block", fontWeight: 600 }}>{f.source === "weather" ? "Good for today's weather" : "Suits the season"}</span>
          {f.concern.name}
        </h2>
        <Link className="tiny" href={href}>See all</Link>
      </div>
      <div className="featured-row">
        {f.picks.map((r) => (
          <Link key={r.product.id} href={`/p/${r.product.id}`} className="featured-item stack" style={{ gap: 4 }}>
            {r.product.imageUrl
              ? <img src={photoUrl(r.product, "small")} alt="" loading="lazy" decoding="async" width={140} height={120} style={{ background: "#ece6da", width: "100%", height: 120, objectFit: "cover", borderRadius: 12 }} />
              : <div className="thumb" style={{ height: 120, width: "100%", background: `${r.maker.brandColor}22` }} aria-hidden="true" />}
            <strong className="small" style={{ lineHeight: 1.25 }}>{r.product.name}</strong>
            <span className="tiny">{r.maker.businessName}{originSuffix(r.maker)} · {r.farButDelivers ? "Delivers" : km(r.distanceKm)}</span>
            <strong className="small">{priceLabel(r.product)}</strong>
          </Link>
        ))}
      </div>
      <p className="tiny" style={{ margin: 0 }}>
        {f.source === "weather" ? "Chosen for today's weather" : "Chosen for the season"}. Every maker with a photo gets an equal turn; picks change daily. Never paid for.
        {f.source === "weather" && <> Weather: <a href="https://open-meteo.com/" rel="noopener" target="_blank">Open-Meteo</a>.</>}
      </p>
    </section>
  );
}
