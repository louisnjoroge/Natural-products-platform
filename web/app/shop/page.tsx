import Link from "next/link";
import { DisclaimerFooter, Logo, SearchBox } from "@/components/ui";
import { getArea, getAreas } from "@/lib/data";
import { km, originSuffix } from "@/lib/format";
import { makerDistance } from "@/lib/search";
import { getAllMakers, getFeatured, getReferenceLists } from "@/lib/catalog";
import { FeaturedConcern } from "@/components/featured";

export const metadata = { title: "Shop" };
const FEATURED_CONCERNS = ["dry-itchy-scalp", "thinning-edges", "dark-spots", "very-dry-skin"];

export default async function Shop({ searchParams }: { searchParams: Promise<{ near?: string }> }) {
  const { near } = await searchParams;
  const area = getArea(near);
  const featured = await getFeatured(area);
  // Today's weather-led concern comes first in the chips.
  const chipSlugs = featured ? [featured.concern.slug, ...FEATURED_CONCERNS.filter((s) => s !== featured.concern.slug)].slice(0, 4) : FEATURED_CONCERNS;
  const refs = await getReferenceLists();
  const concerns = chipSlugs.map((s) => refs.concerns.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => !!c);
  const makers = (await getAllMakers())
    .map((m) => ({ m, d: makerDistance(m, area.lat, area.lng).km })) // nearest of their area, pickup points and shops
    .sort((a, b) => a.d - b.d);
  const nearMakers = makers.filter(({ d }) => d <= 15).slice(0, 6);
  const countrywide = makers.filter(({ m, d }) => d > 15 && m.deliversCountrywide).map(({ m }) => m);

  return (
    <main className="page">
      <div className="row between">
        <Logo />
        <form action="/shop" className="row">
          <label className="tiny" htmlFor="near">Near</label>
          <select id="near" name="near" defaultValue={area.name} className="select">
            {[...new Set(getAreas().map((a) => a.city))].map((city) => (
              <optgroup key={city} label={city}>
                {getAreas().filter((a) => a.city === city).map((a) => <option key={a.name}>{a.name}</option>)}
              </optgroup>
            ))}
          </select>
          <button className="btn secondary" style={{ minHeight: 40, padding: "0 10px" }} type="submit">Go</button>
        </form>
      </div>

      <h1 className="h1">What natural product are you looking for?</h1>
      <SearchBox area={area.name} />

      {featured && <FeaturedConcern f={featured} areaName={area.name} />}

      <div className="stack">
        <span className="small muted">Start with what&apos;s bothering you</span>
        <div className="row wrap">
          {concerns.map((c) => (
            <Link key={c.slug} className="chip concern" href={`/search?q=${encodeURIComponent(c.name)}&near=${encodeURIComponent(area.name)}`}>{c.name}</Link>
          ))}
        </div>
      </div>

      <div className="stack">
        <h2 className="h2">Browse by category</h2>
        <div className="grid2">
          {refs.categories.filter((c) => c.shown !== false).map((c) => (
            <Link key={c.slug} href={`/search?category=${c.slug}&near=${encodeURIComponent(area.name)}`} className="card"><strong className="small">{c.name}</strong></Link>
          ))}
        </div>
      </div>

      <div className="stack">
        <div className="row between">
          <h2 className="h2">Makers near {area.name}</h2>
          <Link href={`/search?view=map&near=${encodeURIComponent(area.name)}`} className="small" style={{ color: "var(--forest)", fontWeight: 600 }}>See on map</Link>
        </div>
        {nearMakers.map(({ m, d }) => (
          <Link key={m.slug} href={`/m/${m.slug}`} className="card row">
            <span style={{ width: 40, height: 40, borderRadius: 12, background: m.brandColor, color: "#fff", display: "grid", placeItems: "center", fontWeight: 700 }}>{m.businessName[0]}</span>
            <span className="stack" style={{ gap: 2 }}>
              <strong className="small">{m.businessName}{originSuffix(m)}</strong>
              <span className="tiny">{m.area} · {km(d)}{m.deliversCountrywide ? " · Delivers countrywide" : ""}</span>
            </span>
          </Link>
        ))}
      </div>

      {countrywide.length > 0 && (
        <div className="stack">
          <h2 className="h2">Delivering countrywide</h2>
          {countrywide.map((m) => (
            <Link key={m.slug} href={`/m/${m.slug}`} className="card row">
              <span style={{ width: 40, height: 40, borderRadius: 12, background: m.brandColor, color: "#fff", display: "grid", placeItems: "center", fontWeight: 700 }}>{m.businessName[0]}</span>
              <span className="stack" style={{ gap: 2 }}>
                <strong className="small">{m.businessName}{originSuffix(m)}</strong>
                <span className="tiny">{m.area} · Delivers countrywide</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <Link href="/recommend" className="note sand"><strong>Your favourite maker not here?</strong> Recommend them and we&apos;ll invite them, free.</Link>
      <DisclaimerFooter />
    </main>
  );
}
