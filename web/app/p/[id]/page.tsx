import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBasket } from "@/components/basket";
import { Pill, ResultRow } from "@/components/ui";
import { getCircleCover, getLiveConcerns, getMakerBySlug, getProduct } from "@/lib/catalog";
import { DEFAULT_AREA } from "@/lib/data";
import { photoUrl, priceLabel, originSuffix } from "@/lib/format";
import { sizesText } from "@/lib/pricing";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProduct(id);
  return { title: p ? p.name : "Product not found" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProduct(id);
  if (!p) notFound();
  const m = await getMakerBySlug(p.makerSlug);
  if (!m) notFound();
  const out = p.availability === "out";
  const cover = out ? await getCircleCover(p, DEFAULT_AREA) : [];
  const concerns = (await getLiveConcerns()).filter((c) => p.concerns.includes(c.slug));

  return (
    <main className="page">
      <Link href={`/m/${m.slug}`} className="tiny">← {m.businessName}{originSuffix(m)} · {m.area}{m.deliversCountrywide ? " · Delivers countrywide" : ""}</Link>
      {p.imageUrl
        ? <img src={photoUrl(p, "large")} alt={p.name} decoding="async" width={480} height={260} style={{ background: "#ece6da", width: "100%", height: 260, objectFit: "cover", borderRadius: 16 }} />
        : <div className="thumb" style={{ height: 200, width: "100%", background: `${m.brandColor}22` }} aria-hidden="true" />}
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="h1" style={{ fontSize: 24 }}>{p.name}</h1>
        <div className="row">
          <strong style={{ fontSize: 18, textDecoration: out ? "line-through" : undefined, color: out ? "var(--faint)" : undefined }}>{priceLabel(p)}</strong>
          <Pill a={p.availability} />
        </div>
      </div>

      {out && cover.length > 0 && (
        <section className="card stack" style={{ border: "2px solid var(--forest)", gap: 10 }}>
          <span className="tiny" style={{ color: "var(--forest)", fontWeight: 600, letterSpacing: ".5px" }}>FROM {m.businessName.toUpperCase()}&apos;S CIRCLE</span>
          <p className="small">{m.businessName.split(" ")[0]} is out today. A partner maker in their Circle has something similar near you:</p>
          {cover.map((r) => <ResultRow key={r.product.id} r={r} />)}
        </section>
      )}

      {!out && (
        <section className="card stack" style={{ gap: 10 }}>
          <strong>How to buy</strong>
          <p className="small muted">You buy directly from {m.businessName}. Asili never holds your money.</p>
          {m.tillNumber && <p className="small">M-Pesa Buy Goods Till: <strong>{m.tillNumber}</strong></p>}
          {m.whatsapp && (
            <AddToBasket
              productId={p.id} name={p.name} priceKes={p.priceKes} priceMaxKes={p.priceMaxKes} sizes={p.sizes} sizePrices={p.sizePrices}
              makerSlug={m.slug} makerName={m.businessName} whatsapp={m.whatsapp}
            />
          )}
          {p.sourceUrl && <a className="btn secondary block" href={p.sourceUrl} rel="noopener" target="_blank">Buy on their website</a>}
          {(m.locations ?? []).map((l) => (
            <p key={l.name} className="small"><strong>{l.kind === "shop" ? "Shop" : "Pickup"}:</strong> {l.name}, {l.address}{l.hours ? ` (${l.hours})` : ""}</p>
          ))}
          {(m.locations ?? []).length > 0 && <Link className="btn secondary block" href={`/m/${m.slug}#pickup`}>Get directions</Link>}
          {m.deliversCountrywide && <p className="small">Delivers countrywide by courier.</p>}
          <p className="tiny">In-app ordering with M-Pesa code confirmation is coming next.</p>
        </section>
      )}

      <section className="stack">
        <h2 className="h2">About this product</h2>
        <p className="small">{p.description}</p>
        <p className="small"><strong>Ingredients:</strong> {p.ingredients}</p>
        {p.freeFrom.length > 0 && <div className="row wrap">{p.freeFrom.map((f) => <span key={f} className="chip">{f}</span>)}</div>}
        {sizesText(p) && <p className="small"><strong>Sizes:</strong> {sizesText(p)}</p>}
        <p className="small"><strong>How to use:</strong> {p.howToUse}</p>
        {concerns.length > 0 && (p.concernsFromMaker === false
          ? <p className="small"><strong>May suit:</strong> {concerns.map((c) => c.name.toLowerCase()).join(", ")}. <span className="muted">(Asili&rsquo;s suggestion from the description on the maker&rsquo;s website.)</span></p>
          : <p className="small"><strong>The maker lists it for:</strong> {concerns.map((c) => c.name.toLowerCase()).join(", ")}.</p>)}
      </section>

      <p className="tiny">
        Descriptions are the maker&apos;s own. Asili doesn&apos;t claim this product cures or treats anything. Check the ingredients and try a little first.{" "}
        <Link href="/about-our-products" style={{ color: "var(--forest)", fontWeight: 600 }}>More</Link>
      </p>
      <Link className="tiny" style={{ color: "var(--muted)", textDecoration: "underline" }}
        href={`/report?maker=${encodeURIComponent(m.slug)}&product=${encodeURIComponent(p.id)}&name=${encodeURIComponent(`${p.name} by ${m.businessName}`)}`}>
        Report a problem with this product
      </Link>
    </main>
  );
}
