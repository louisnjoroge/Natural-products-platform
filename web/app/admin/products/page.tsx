"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { ReasonButton, useAction, useAdminData } from "@/components/admin-shell";
import { admin, HIDDEN_LABEL, STATUS_LABEL } from "@/lib/admin";
import { kes } from "@/lib/format";
import { findHealthClaims } from "@/lib/rules";

type Show = "all" | "shown" | "hidden" | "admin_hidden";

export default function AdminProductsPage() {
  return <Suspense fallback={<p className="adm-sub">Loading</p>}><AdminProducts /></Suspense>;
}

function AdminProducts() {
  const maker = useSearchParams().get("maker") ?? "";
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  const [category, setCategory] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [wordingOnly, setWordingOnly] = useState(false);

  // Search as you type, but not on every key press.
  useEffect(() => { const t = setTimeout(() => setText(typed), 300); return () => clearTimeout(t); }, [typed]);

  const cats = useAdminData(() => admin.categories());
  const { data, error, reload } = useAdminData(() => admin.products({ text, maker, category, show }), [text, maker, category, show]);
  const { busy, run, Message } = useAction(reload);

  const rows = (data ?? [])
    .map((p) => ({ p, claims: findHealthClaims(`${p.name}\n${p.description ?? ""}`) }))
    .filter((r) => !wordingOnly || r.claims.length > 0);
  const makerName = maker && data?.[0]?.makers?.business_name;

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Products</h1>
          <p className="adm-sub">
            {data ? `${rows.length} shown here${data.length === 200 ? " (first 200, narrow the search)" : ""}` : "Loading"}
            {maker && <> · {makerName ?? "One maker"} · <Link href="/admin/products">All makers</Link></>}
          </p>
        </div>
        <div className="adm-filters">
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Product name" aria-label="Search products" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">Any category</option>
            {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.shown ? "" : " (hidden shelf)"}</option>)}
          </select>
          <select value={show} onChange={(e) => setShow(e.target.value as Show)} aria-label="Shown or hidden">
            <option value="all">Shown and hidden</option>
            <option value="shown">Shown</option>
            <option value="hidden">Hidden</option>
            <option value="admin_hidden">Hidden by Asili</option>
          </select>
          <label className="adm-row" style={{ gap: 6 }}><input type="checkbox" checked={wordingOnly} onChange={(e) => setWordingOnly(e.target.checked)} /> Health wording</label>
        </div>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}
      <Message />

      <section className="adm-panel" style={{ overflowX: "auto" }}>
        <table className="adm-table cards">
          <thead><tr><th /><th>Product</th><th>Shelf</th><th className="num">Price</th><th>Shown to buyers</th><th /></tr></thead>
          <tbody>
            {rows.map(({ p, claims }) => (
              <tr key={p.id}>
                <td>{p.image_url ? <img className="adm-thumb" src={p.image_url} alt="" loading="lazy" /> : <span className="adm-thumb" />}</td>
                <td>
                  {p.public_id && p.is_published ? <Link className="name" href={`/p/${p.public_id}`} target="_blank">{p.name}</Link> : <span className="name" style={{ fontWeight: 500 }}>{p.name}</span>}
                  <div className="adm-tag">{p.makers?.business_name}{p.makers && p.makers.status !== "active" ? ` (${STATUS_LABEL[p.makers.status]})` : ""}</div>
                  {claims.length > 0 && <div className="adm-tag warn">Health wording: {claims.join(", ")}</div>}
                </td>
                <td data-label="Shelf">
                  <select value={p.categories?.slug ?? ""} disabled={busy} aria-label={`Shelf for ${p.name}`}
                    onChange={(e) => run(() => admin.moveProduct(p.id, e.target.value), `${p.name} moved`)}>
                    {!p.categories && <option value="">None</option>}
                    {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.shown ? "" : " (hidden shelf)"}</option>)}
                  </select>
                  {p.category_by_admin && <div className="adm-tag">Set by Asili</div>}
                </td>
                <td className="num" data-label="Price">{kes(Number(p.price_kes))}</td>
                <td data-label="Shown to buyers">
                  {p.is_published ? "Yes" : <>No<div className="adm-tag">{HIDDEN_LABEL[p.hidden_reason ?? ""] ?? "Hidden"}{p.admin_note ? `: ${p.admin_note}` : ""}</div></>}
                </td>
                <td>
                  {p.hidden_reason === "admin_hidden"
                    ? <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.showProduct(p.id), `${p.name} is shown again`)}>Show again</button>
                    : <ReasonButton label="Hide" placeholder="Why (e.g. claims to cure eczema)" danger busy={busy}
                        onConfirm={(r) => run(() => admin.hideProduct(p.id, r), `${p.name} is hidden`)} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && rows.length === 0 && <p className="adm-empty">No products match.</p>}
      </section>
    </>
  );
}
