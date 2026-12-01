"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useDemo } from "@/components/demo";
import { LogoMark, Pill } from "@/components/ui";
import { getConcerns } from "@/lib/data";
import { priceLabel, whatsappLink } from "@/lib/format";
import { effectiveAvailability } from "@/lib/search";

export default function MyShopPreview() {
  const router = useRouter();
  const { ready, session, shop, products } = useDemo();
  useEffect(() => {
    if (ready && (!session || !shop)) router.replace("/sell");
  }, [ready, session, shop, router]);
  if (!ready || !session || !shop) return <main className="page"><p className="muted">Loading…</p></main>;

  const concernName = new Map(getConcerns().map((c) => [c.slug, c.name]));
  const wa = whatsappLink(shop.whatsapp, `Hi ${shop.businessName}, I found you on Asili.`);

  return (
    <main>
      <div style={{ height: 120, background: "var(--forest)", position: "relative" }}>
        <Link href="/sell" className="row" style={{ position: "absolute", left: 16, top: 16, background: "rgba(255,255,255,.92)", borderRadius: 999, padding: "6px 12px 6px 8px", fontSize: 12, fontWeight: 600 }}>
          <LogoMark size={20} /> Back to my shop
        </Link>
      </div>
      <div className="page" style={{ marginTop: -30, paddingTop: 0 }}>
        <div style={{ width: 64, height: 64, borderRadius: 18, background: "var(--forest)", border: "4px solid var(--cream)", color: "#fff", display: "grid", placeItems: "center", font: "700 24px var(--display)" }}>{shop.businessName[0]}</div>
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="h1" style={{ fontSize: 24 }}>{shop.businessName}</h1>
          {shop.tagline && <p className="small muted">{shop.tagline}</p>}
          <p className="tiny">asili.co.ke/{shop.slug} · {shop.area}{shop.deliversCountrywide ? " · Delivers countrywide" : ""} · Not yet verified</p>
        </div>
        <div className="row wrap">
          {wa && <a className="chip" href={wa} rel="noopener" target="_blank">WhatsApp</a>}
          {shop.website && <a className="chip" href={shop.website.startsWith("http") ? shop.website : `https://${shop.website}`} rel="noopener" target="_blank">Website</a>}
        </div>
        {(shop.locations ?? []).map((l) => (
          <div key={l.name} className="card stack" style={{ gap: 2 }}>
            <strong className="small">{l.kind === "shop" ? "Shop" : "Pickup point"}: {l.name}</strong>
            <span className="tiny">{l.address} · {l.area}{l.hours ? ` · ${l.hours}` : ""}</span>
          </div>
        ))}
        <div className="note green small">This is how buyers will see your shop. (Preview: in demo mode only you can see it.)</div>
        <div className="stack" style={{ gap: 10 }}>
          {products.length === 0 && <p className="small muted">Your products will appear here.</p>}
          {products.map((p) => (
            <div key={p.id} className="card stack" style={{ gap: 4 }}>
              <div className="row between"><strong className="small">{p.name}</strong><strong className="small">{priceLabel(p)}</strong></div>
              <span><Pill a={effectiveAvailability(p)} /></span>
              {p.concerns.length > 0 && <span className="tiny">Helps with: {p.concerns.map((c) => concernName.get(c)?.toLowerCase()).join(", ")}</span>}
              {p.freeFrom.length > 0 && <span className="tiny">{p.freeFrom.join(" · ")}</span>}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
