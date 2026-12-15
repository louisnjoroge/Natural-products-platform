import { after } from "next/server";
import { countEvent } from "@/lib/counts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DisclaimerFooter, LogoMark, Pill, ResultRow } from "@/components/ui";
import { getMakerBySlug, getMakerProducts, searchInMaker } from "@/lib/catalog";
import { DEFAULT_AREA, getArea, getCirclePartners } from "@/lib/data";
import { DirectionsMap } from "@/components/directions-map";
import { photoUrl, priceLabel, readableOnWhite, whatsappLink } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = await getMakerBySlug(slug);
  return { title: m ? m.businessName : "Shop not found" };
}

export default async function Storefront({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; near?: string }> }) {
  const { slug } = await params;
  const { q = "", near } = await searchParams;
  const buyerArea = near ? getArea(near) : DEFAULT_AREA;
  const m = await getMakerBySlug(slug);
  if (!m) notFound();
  if (!q.trim()) after(() => countEvent("maker_view", m.slug));
  const brand = readableOnWhite(m.brandColor); // white text on the maker's colour must stay readable
  const products = await getMakerProducts(m.slug);
  const partners = getCirclePartners(m.slug);
  const found = q.trim() ? (await searchInMaker(q, m.slug, DEFAULT_AREA)).results : null;
  const wa = whatsappLink(m.whatsapp, `Hi ${m.businessName}, I found you on Asili.`);

  return (
    <main>
      <div style={{ height: 140, background: brand, position: "relative" }}>
        <Link href="/shop" className="row" style={{ position: "absolute", left: 16, top: 16, background: "rgba(255,255,255,.92)", borderRadius: 999, padding: "6px 12px 6px 8px", fontSize: 12, fontWeight: 600 }}>
          <LogoMark size={20} /> asili
        </Link>
      </div>
      <div className="page" style={{ marginTop: -34, paddingTop: 0 }}>
        <div className="row between" style={{ alignItems: "flex-end" }}>
          <div style={{ width: 68, height: 68, borderRadius: 20, background: brand, border: "4px solid var(--cream)", color: "#fff", display: "grid", placeItems: "center", font: "700 26px var(--display)" }}>{m.businessName[0]}</div>
          <div className="row">
            {/* "Follow" appears here once buyers can have accounts. */}
            {m.websiteUrl && <a className="btn secondary" style={{ minHeight: 40 }} href={m.websiteUrl} rel="noopener" target="_blank">Website</a>}
          </div>
        </div>
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="h1" style={{ fontSize: 24 }}>{m.businessName}</h1>
          <p className="small muted">{m.tagline}</p>
          {m.dataOrigin === "sample"
            ? <span className="pill ask" style={{ alignSelf: "flex-start" }}>Sample maker (made up for testing)</span>
            : m.testListing && <span className="pill ask" style={{ alignSelf: "flex-start" }}>Test listing</span>}
          <p className="tiny">asili.co.ke/{m.slug} · {m.area}{m.deliversCountrywide ? " · Delivers countrywide" : ""}{m.verified ? <> · <Link href="/terms#verified" style={{ textDecoration: "underline" }}>Verified maker</Link></> : " · Not yet verified"}</p>
        </div>
        <div className="row wrap">
          {wa && <a className="chip" href={wa} rel="noopener" target="_blank">WhatsApp</a>}
          {m.instagram && <a className="chip" href={`https://instagram.com/${m.instagram}`} rel="noopener" target="_blank">Instagram</a>}
        </div>

        {m.syncedFrom && <div className="note green small">Products synced from {m.syncedFrom}. Prices and stock follow the maker&apos;s website.</div>}

        {m.locations && m.locations.length > 0 && (
          <section id="pickup" className="stack" style={{ gap: 8 }}>
            <h2 className="h2">Pickup &amp; shops</h2>
            <DirectionsMap locations={m.locations} brandColor={brand}
              fallback={{ lat: buyerArea.lat, lng: buyerArea.lng, name: buyerArea.name }} />
          </section>
        )}

        <form action={`/m/${m.slug}`} className="search" role="search" style={{ borderColor: brand }}>
          <input name="q" defaultValue={q} placeholder={`Search ${m.businessName}: "very dry skin"…`} aria-label={`Search ${m.businessName}`} />
          <button className="btn primary" style={{ background: brand }} type="submit">Search</button>
        </form>

        {partners.length > 0 && (
          <div className="note green">In a Circle with {partners.map((p) => p.businessName).join(" & ")}. If {m.businessName.split(" ")[0]} is sold out, a partner maker in their Circle may be able to fill your order.</div>
        )}

        {found ? (
          <div className="stack" style={{ gap: 10 }}>
            <h2 className="h2">{found.length ? `Matches for "${q}"` : `Nothing here for "${q}" yet`}</h2>
            {found.map((r) => <ResultRow key={r.product.id} r={r} showMaker={false} />)}
          </div>
        ) : (
          <div className="grid2">
            {products.map((p) => (
              <Link key={p.id} href={`/p/${p.id}`} className="card stack" style={{ gap: 4 }}>
                {p.imageUrl
                  ? <img src={photoUrl(p, "small")} alt="" loading="lazy" decoding="async" width={170} height={110} style={{ background: "#ece6da", height: 110, width: "100%", objectFit: "cover", borderRadius: 10 }} />
                  : <div className="thumb" style={{ height: 90, background: `${brand}22` }} />}
                <strong className="small">{p.name}</strong>
                <span><Pill a={p.availability} /></span>
                <strong className="small">{priceLabel(p)}</strong>
              </Link>
            ))}
          </div>
        )}
        <Link className="tiny" style={{ color: "var(--muted)", textDecoration: "underline" }}
          href={`/report?maker=${encodeURIComponent(m.slug)}&name=${encodeURIComponent(m.businessName)}`}>
          Report a problem with this maker
        </Link>
        <DisclaimerFooter />
      </div>
    </main>
  );
}
