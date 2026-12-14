"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DemoBanner, MakerLoading, useMakerPage } from "@/components/demo";
import { DeleteAccount } from "@/components/delete-account";
import { LoginMethods } from "@/components/login-methods";
import { Logo } from "@/components/ui";
import { store, storeMode } from "@/lib/maker-store";
import { AVAILABILITY_LABEL, priceLabel } from "@/lib/format";
import { effectiveAvailability } from "@/lib/search";
import type { Availability } from "@/lib/types";
import { productsCsv } from "@/lib/export";
import { PRIVACY_CONTACT } from "@/lib/privacy";
import type { DemoShop } from "@/lib/demo-store";

const STATES: Availability[] = ["available", "low", "out"];
const COLORS: Record<string, string> = { available: "var(--forest)", low: "var(--low)", out: "var(--out)" };

export default function MyShop() {
  const router = useRouter();
  const { allowed, session, shop, products, refresh, error } = useMakerPage("shop", "/sell");

  if (!allowed || !session || !shop) return <MakerLoading />;

  const stale = products.filter((p) => effectiveAvailability(p) === "ask").length;

  return (
    <main className="page">
      <div className="row between">
        <Logo />
        <button className="btn secondary" style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }} onClick={async () => { await store.signOut(); router.push("/"); }}>Log out</button>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="tiny">{shop.area} · {session.phone}</span>
        <h1 className="h1" style={{ fontSize: 26 }}>{shop.businessName}</h1>
      </div>
      <DemoBanner />
      <ShopStatus status={shop.status} note={shop.statusNote} />
      {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}

      <div className="card stack" style={{ border: "1.5px solid var(--forest)" }}>
        <span className="tiny">Your shop link</span>
        <strong>asili.co.ke/<span style={{ color: "var(--forest)" }}>{shop.slug}</span></strong>
        <Link href="/sell/shop" className="small" style={{ color: "var(--forest)", fontWeight: 600 }}>See my shop as a buyer →</Link>
      </div>

      <Link href="/sell/locations" className="card row between">
        <span className="stack" style={{ gap: 2 }}><strong className="small">Pickup points &amp; shops</strong><span className="tiny">{shop.locations?.length ? `${shop.locations.length} listed` : "Add where buyers can collect or visit"}</span></span>
        <span aria-hidden="true">→</span>
      </Link>

      <Link href="/sell/import" className="card row" style={{ background: "var(--forest-tint)", border: "none" }}>
        <span className="stack" style={{ gap: 2 }}><strong className="small">Have a website or online shop?</strong><span className="tiny">Bring all your products in at once.</span></span>
      </Link>

      <div className="grid2">
        <Link href="/sell/add" className="btn primary">Add a product</Link>
        <button className="btn secondary" onClick={async () => { await store.confirmAll(); await refresh(); }} disabled={!products.length}>Nothing changed</button>
      </div>
      {products.length > 0 && (
        <button className="small" style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, color: "var(--forest)", fontWeight: 600, cursor: "pointer" }}
          onClick={() => {
            const url = URL.createObjectURL(new Blob([productsCsv(products)], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `${shop.slug}-products.csv`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}>
          Download my products (spreadsheet) ↓
        </button>
      )}

      {stale > 0 && (
        <div className="note sand small">
          <strong>{stale} product{stale > 1 ? "s" : ""} not confirmed in 5 days.</strong> Buyers see &ldquo;Ask maker&rdquo; until you confirm.
        </div>
      )}

      <div className="stack" style={{ gap: 10 }}>
        <h2 className="h2">Stock</h2>
        {products.length === 0 && <p className="small muted">No products yet. Add your first one: it takes a minute.</p>}
        {products.map((p) => (
          <div key={p.id} className="card stack" style={{ gap: 10 }}>
            <div className="row between">
              <strong className="small">{p.name}</strong>
              <span className="small">{priceLabel(p)}</span>
            </div>
            {p.awaitingApproval && (
              <div className="note sand small row between" style={{ gap: 8, flexWrap: "wrap" }}>
                <span>From your website. Buyers don&rsquo;t see it until you say OK.</span>
                <button className="btn primary" style={{ minHeight: 40 }} onClick={async () => { await store.approveProduct(p.id); await refresh(); }}>Show on Asili</button>
              </div>
            )}
            <Link href={`/sell/edit/${p.id}`} className="small" style={{ color: "var(--forest)", fontWeight: 600, alignSelf: "flex-start" }}>
              Edit price, sizes or details →
            </Link>
            <div role="group" aria-label={`Availability of ${p.name}`} className="row" style={{ background: "#f1f0eb", borderRadius: 10, padding: 3, gap: 2 }}>
              {STATES.map((s) => {
                const active = p.availability === s;
                return (
                  <button key={s} aria-pressed={active} onClick={async () => { await store.setAvailability(p.id, s); await refresh(); }}
                    style={{ flex: 1, height: 38, border: "none", borderRadius: 8, font: `${active ? 600 : 500} 13px var(--body)`, background: active ? COLORS[s] : "transparent", color: active ? "#fff" : "var(--muted)" }}>
                    {AVAILABILITY_LABEL[s]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <LoginMethods />

      <DeleteAccount />

      <button className="btn secondary block" onClick={async () => { if (window.confirm(storeMode === "db" ? "Delete your test shop, its products and pickup points? This can't be undone." : "Delete your demo shop and products from this phone?")) { await store.reset(); router.push("/"); } }}>
        {storeMode === "db" ? "Delete my test shop" : "Start the demo over"}
      </button>
    </main>
  );
}

/** Why buyers can't see the shop right now (set by Asili), in a calm tone. */
function ShopStatus({ status, note }: { status: DemoShop["status"]; note?: string }) {
  const reach = PRIVACY_CONTACT ? ` You can reach Asili at ${PRIVACY_CONTACT}.` : " Asili will get in touch on WhatsApp.";
  if (status === "pending") {
    return (
      <p className="note sand" role="status">
        Your shop is waiting for a quick check by Asili. Buyers will see it once it&apos;s approved, usually within a day.
        You can add products in the meantime.
      </p>
    );
  }
  if (status === "suspended" || status === "paused") {
    return (
      <p className="note sand" role="status">
        Asili has paused your shop, so buyers can&apos;t see it for now.{note ? ` Reason: ${note.replace(/\.+$/, "")}.` : ""}{reach}
      </p>
    );
  }
  return null;
}
