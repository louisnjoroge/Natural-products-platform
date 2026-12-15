import Link from "next/link";
import { AVAILABILITY_LABEL, km, photoUrl, priceLabel, originSuffix } from "@/lib/format";
import type { Availability, SearchResult } from "@/lib/types";

export function LogoMark({ size = 28, drop = "#E8A33D", leaf = "#1E5B3F", vein = "#F7F6F1" }: { size?: number; drop?: string; leaf?: string; vein?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 4C32 4 11 28 11 41a21 21 0 0 0 42 0C53 28 32 4 32 4z" fill={drop} />
      <path d="M32 54C21 48 21 35 32 25C43 35 43 48 32 54z" fill={leaf} />
      <path d="M32 51V31" stroke={vein} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="row" aria-label="Asili home">
      <LogoMark />
      <span style={{ font: "800 24px var(--display)", letterSpacing: "-0.03em", color: light ? "#fff" : "var(--forest)" }}>asili</span>
    </Link>
  );
}

export function Pill({ a }: { a: Availability }) {
  return <span className={`pill ${a}`}>{AVAILABILITY_LABEL[a]}</span>;
}

export function Thumb({ size = 64, color = "var(--sand)" }: { size?: number; color?: string }) {
  return <div className="thumb" style={{ width: size, height: size, background: color }} aria-hidden="true" />;
}

export function ResultRow({ r, showMaker = true }: { r: SearchResult; showMaker?: boolean }) {
  return (
    <Link href={`/p/${r.product.id}`} className="card result">
      {r.product.imageUrl
        ? <img src={photoUrl(r.product, "small")} alt="" loading="lazy" decoding="async" width={64} height={64} style={{ background: "#ece6da", width: 64, height: 64, objectFit: "cover", borderRadius: 12, flex: "0 0 64px" }} />
        : <Thumb color={`${r.maker.brandColor}22`} />}
      <div className="stack" style={{ gap: 3, flex: 1, minWidth: 0 }}>
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <strong style={{ fontSize: 14 }}>{r.product.name}</strong>
          <strong style={{ fontSize: 14, whiteSpace: "nowrap" }}>{priceLabel(r.product)}</strong>
        </div>
        {showMaker && (
          <span className="tiny">
            {r.maker.businessName}{originSuffix(r.maker)} ·{" "}
            {r.farButDelivers
              ? `${r.maker.area} · Delivers countrywide`
              : r.via
                ? `${r.via.kind === "shop" ? "Shop" : "Pickup"}: ${r.via.name} · ${km(r.distanceKm)}`
                : km(r.distanceKm)}
          </span>
        )}
        {r.matchedConcern && (
          <span className="small" style={{ color: "var(--forest)" }}>
            Listed for {r.matchedConcern.name.toLowerCase()}{r.product.ingredients ? ` · ${r.product.ingredients}` : ""}
          </span>
        )}
        <span><Pill a={r.product.availability} /></span>
      </div>
    </Link>
  );
}

export function SearchBox({ q = "", area, action = "/search", placeholder = "A product, or what's bothering you…" }: { q?: string; area?: string; action?: string; placeholder?: string }) {
  return (
    <form action={action} className="search" role="search">
      <input name="q" defaultValue={q} placeholder={placeholder} aria-label="Search" />
      {area && <input type="hidden" name="near" value={area} />}
      <button className="btn primary" type="submit">Search</button>
    </form>
  );
}

export function DisclaimerFooter() {
  return (
    <footer className="footer stack">
      <p>
        Asili connects you with independent makers. We don&apos;t own, make, sell or distribute these products, and
        don&apos;t claim they cure or treat anything. Many draw on traditional remedies; you choose whether to use them.
        See a doctor for anything serious.
      </p>
      <Link href="/about-our-products" style={{ color: "var(--forest)", fontWeight: 600 }}>Read more about our products</Link>
      <span className="row" style={{ gap: 16 }}>
        <Link href="/privacy" style={{ color: "var(--forest)", fontWeight: 600 }}>Your privacy</Link>
        <Link href="/terms" style={{ color: "var(--forest)", fontWeight: 600 }}>Terms of use</Link>
      </span>
    </footer>
  );
}
