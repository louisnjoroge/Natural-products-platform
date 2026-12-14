"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { ReasonButton, useAction, useAdminData } from "@/components/admin-shell";
import { admin, ORIGIN_LABEL, shortDate, STATUS_LABEL, syncProblem, type AdminMaker, type Origin } from "@/lib/admin";

export default function AdminMakerPage() {
  return <Suspense fallback={<p className="adm-sub">Loading</p>}><AdminMaker /></Suspense>;
}

function AdminMaker() {
  const id = useSearchParams().get("id") ?? "";
  const { data, error, reload } = useAdminData(async () => {
    const [maker, locations, log, areas] = await Promise.all([admin.maker(id), admin.makerLocations(id), admin.log(id), admin.areas()]);
    return { maker, locations, log, areas };
  }, [id]);
  const { busy, run, Message } = useAction(reload);

  if (error) return <p className="adm-msg err" role="alert">{error}</p>;
  if (!data) return <p className="adm-sub">Loading</p>;
  const m = data.maker;
  if (!m) return <p className="adm-empty">Maker not found. <Link href="/admin/makers">All makers</Link></p>;

  return (
    <>
      <header className="adm-head">
        <div>
          <p className="adm-sub"><Link href="/admin/makers">Makers</Link></p>
          <h1>{m.business_name}</h1>
          <p className="adm-sub">
            <span className={`adm-dot ${m.status}`}>{STATUS_LABEL[m.status]}</span> · {ORIGIN_LABEL[m.data_origin]} · {m.areas?.name}
            {m.verified_at ? " · Verified" : ""}
          </p>
        </div>
        <div className="adm-row">
          {m.status === "active" && <Link className="adm-btn small" href={`/m/${m.slug}`} target="_blank">Buyer page</Link>}
          {m.whatsapp && <a className="adm-btn small" href={`https://wa.me/${m.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {m.website_url && <a className="adm-btn small" href={m.website_url} target="_blank" rel="noopener noreferrer">Website</a>}
        </div>
      </header>
      <Message />

      <section className="adm-panel">
        <h2>Shop status</h2>
        <div className="adm-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {m.status === "pending" && <p style={{ margin: 0 }}>This shop is waiting for approval. Buyers can&apos;t see it yet.</p>}
          {m.status === "suspended" && <p style={{ margin: 0 }}>Locked. The maker sees: &ldquo;{m.status_note}&rdquo;</p>}
          {m.status === "active" && <p style={{ margin: 0 }}>Live: buyers can see this shop and its products.</p>}
          <div className="adm-row">
            {m.status === "pending" && <button className="adm-btn primary" disabled={busy} onClick={() => run(() => admin.setStatus(m.id, "active"), "Approved: the shop is live")}>Approve</button>}
            {m.status !== "active" && m.status !== "pending" && <button className="adm-btn primary" disabled={busy} onClick={() => run(() => admin.setStatus(m.id, "active"), "Unlocked: the shop is live again")}>Unlock</button>}
            {m.status !== "suspended" && <ReasonButton label="Lock shop" placeholder="Why (the maker sees this)" danger busy={busy}
              onConfirm={(r) => run(() => admin.setStatus(m.id, "suspended", r), "Locked: buyers can't see this shop")} />}
          </div>
        </div>
      </section>

      <div className="adm-grid2">
        <Details m={m} areas={data.areas} busy={busy} run={run} />
        <Verification m={m} busy={busy} run={run} />
      </div>

      {m.synced_from && (
        <section className="adm-panel">
          <h2>Website</h2>
          <div className="adm-pad adm-row" style={{ justifyContent: "space-between" }}>
            <span>
              Read from {m.synced_from}. Last read <span className={syncProblem(m) ? "adm-tag warn" : undefined}>{shortDate(m.last_synced_at)}</span>.
              {" "}New products {m.auto_publish_website ? "go live automatically" : "wait for the maker's OK"}.
            </span>
            <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.resync(m.id), "Will be read again at the next visit to their page")}>Read again</button>
          </div>
        </section>
      )}

      <section className="adm-panel">
        <h2>Shops and pickup points</h2>
        {data.locations.length === 0 && <p className="adm-empty">None listed. Buyers see the maker at their area.</p>}
        <ul className="adm-log" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {data.locations.map((l) => (
            <li key={l.id}><span className="adm-tag">{l.kind === "shop" ? "Shop" : "Pickup point"}</span><span>{l.name}{l.address ? ` · ${l.address}` : ""}{l.hours ? ` · ${l.hours}` : ""}</span></li>
          ))}
        </ul>
      </section>

      <section className="adm-panel">
        <div className="adm-row" style={{ justifyContent: "space-between", padding: "16px 20px 0" }}>
          <h2 style={{ padding: 0, fontSize: 15, fontWeight: 600, fontFamily: "var(--body)" }}>Products</h2>
          <Link href={`/admin/products?maker=${m.id}`} style={{ color: "var(--forest)", fontWeight: 500 }}>{m.products[0]?.count ?? 0} products</Link>
        </div>
        <p className="adm-pad adm-sub" style={{ margin: 0 }}>Hide a product or move it to another shelf from the products page.</p>
      </section>

      <section className="adm-panel">
        <h2>Log for this maker</h2>
        {data.log.length === 0 && <p className="adm-empty">No admin actions yet.</p>}
        <ul className="adm-log" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {data.log.map((l) => <li key={l.id}><time>{shortDate(l.at)}</time><span><strong>{l.action}</strong>{l.reason ? ` · ${l.reason}` : ""}</span></li>)}
        </ul>
      </section>
    </>
  );
}

type Run = (fn: () => Promise<unknown>, done: string) => Promise<void>;

function Details({ m, areas, busy, run }: { m: AdminMaker; areas: { id: number; name: string; lat: number; lng: number }[]; busy: boolean; run: Run }) {
  const [origin, setOrigin] = useState<Origin>(m.data_origin);
  const [area, setArea] = useState(m.area_id);
  const [lat, setLat] = useState(String(m.approx_lat));
  const [lng, setLng] = useState(String(m.approx_lng));
  const [countrywide, setCountrywide] = useState(m.delivers_countrywide);
  const [autoPublish, setAutoPublish] = useState(m.auto_publish_website);
  const [reason, setReason] = useState("");
  useEffect(() => {
    setOrigin(m.data_origin); setArea(m.area_id); setLat(String(m.approx_lat)); setLng(String(m.approx_lng));
    setCountrywide(m.delivers_countrywide); setAutoPublish(m.auto_publish_website);
  }, [m]);

  const changes: Parameters<typeof admin.updateMaker>[1] = {};
  if (origin !== m.data_origin) changes.data_origin = origin;
  if (area !== m.area_id) changes.area_id = area;
  else if (Number(lat) !== m.approx_lat || Number(lng) !== m.approx_lng) { changes.approx_lat = Number(lat); changes.approx_lng = Number(lng); }
  if (countrywide !== m.delivers_countrywide) changes.delivers_countrywide = countrywide;
  if (autoPublish !== m.auto_publish_website) changes.auto_publish_website = autoPublish;
  const changed = Object.keys(changes).length > 0;

  return (
    <section className="adm-panel">
      <h2>Details Asili looks after</h2>
      <form className="adm-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}
        onSubmit={(e) => { e.preventDefault(); if (changed) run(() => admin.updateMaker(m.id, changes, reason), "Saved"); setReason(""); }}>
        <label className="adm-field">Label
          <select value={origin} onChange={(e) => setOrigin(e.target.value as Origin)}>
            {(["sample", "test", "live"] as Origin[]).map((o) => <option key={o} value={o}>{ORIGIN_LABEL[o]}</option>)}
          </select>
        </label>
        <label className="adm-field">Area
          <select value={area} onChange={(e) => setArea(Number(e.target.value))}>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        {area === m.area_id && (
          <div className="adm-row" style={{ flexWrap: "nowrap" }}>
            <label className="adm-field" style={{ flex: 1 }}>Map point (latitude)<input type="text" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} /></label>
            <label className="adm-field" style={{ flex: 1 }}>Longitude<input type="text" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} /></label>
          </div>
        )}
        {area !== m.area_id && <p className="adm-sub" style={{ margin: 0 }}>The map point moves to the centre of the new area.</p>}
        <label className="adm-row"><input type="checkbox" checked={countrywide} onChange={(e) => setCountrywide(e.target.checked)} /> Delivers countrywide</label>
        {m.synced_from && <label className="adm-row"><input type="checkbox" checked={autoPublish} onChange={(e) => setAutoPublish(e.target.checked)} /> New products from their website go live automatically</label>}
        <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why (for the log, optional)" maxLength={300} aria-label="Reason for the change" />
        <div><button className="adm-btn primary" type="submit" disabled={busy || !changed}>Save changes</button></div>
      </form>
    </section>
  );
}

function Verification({ m, busy, run }: { m: AdminMaker; busy: boolean; run: Run }) {
  const [phone, setPhone] = useState(false);
  const [business, setBusiness] = useState(false);
  return (
    <section className="adm-panel">
      <h2>Verified maker</h2>
      <div className="adm-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {m.verified_at ? (
          <>
            <p style={{ margin: 0 }}>Verified on {shortDate(m.verified_at)}. Buyers see &ldquo;Verified maker&rdquo;.</p>
            <div><button className="adm-btn small danger" disabled={busy} onClick={() => run(() => admin.verify(m.id, false, { phone_confirmed: false, business_seen: false }), "Verification removed")}>Remove verification</button></div>
          </>
        ) : m.data_origin === "sample" ? (
          <p className="adm-sub" style={{ margin: 0 }}>Made-up sample makers are never verified.</p>
        ) : (
          <>
            <p className="adm-sub" style={{ margin: 0 }}>Only after both checks, as the terms promise buyers.</p>
            <label className="adm-row"><input type="checkbox" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> I confirmed the phone number belongs to this business</label>
            <label className="adm-row"><input type="checkbox" checked={business} onChange={(e) => setBusiness(e.target.checked)} /> I saw their business details (registration or permit)</label>
            <div><button className="adm-btn primary" disabled={busy || !phone || !business}
              onClick={() => run(() => admin.verify(m.id, true, { phone_confirmed: phone, business_seen: business }), "Verified")}>Mark as verified</button></div>
          </>
        )}
      </div>
    </section>
  );
}
