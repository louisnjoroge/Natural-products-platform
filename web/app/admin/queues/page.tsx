"use client";
import Link from "next/link";
import { useState } from "react";

import { ReasonButton, useAction, useAdminData } from "@/components/admin-shell";
import { admin, shortDate, syncProblem, type Recommendation, type Report } from "@/lib/admin";

export default function AdminQueues() {
  const { data, error, reload } = useAdminData(async () => {
    const [makers, reports, recommendations] = await Promise.all([admin.makers(), admin.reports(), admin.recommendations()]);
    return {
      pending: makers.filter((m) => m.status === "pending"),
      sync: makers.filter((m) => syncProblem(m)),
      reports: reports.filter((r) => r.status === "open" || r.status === "reviewing"),
      closedReports: reports.filter((r) => r.status === "actioned" || r.status === "dismissed").length,
      recommendations: recommendations.filter((r) => r.status === "new" || r.status === "invited"),
    };
  });
  const { busy, run, Message } = useAction(reload);

  return (
    <>
      <header className="adm-head"><div><h1>To do</h1><p className="adm-sub">Everything waiting for a decision</p></div></header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}
      <Message />

      <section id="shops" className="adm-panel">
        <h2>Shops waiting for approval</h2>
        {data && data.pending.length === 0 && <p className="adm-empty">No shops waiting.</p>}
        {data && data.pending.length > 0 && (
          <table className="adm-table cards">
            <thead><tr><th>Shop</th><th>Area</th><th>WhatsApp</th><th className="num">Products</th><th>Created</th><th /></tr></thead>
            <tbody>
              {data.pending.map((m) => (
                <tr key={m.id}>
                  <td><Link className="name" href={`/admin/maker?id=${m.id}`}>{m.business_name}</Link></td>
                  <td data-label="Area">{m.areas?.name}</td>
                  <td data-label="WhatsApp">{m.whatsapp ?? "None"}</td>
                  <td className="num" data-label="Products">{m.products[0]?.count ?? 0}</td>
                  <td data-label="Created">{shortDate(m.created_at)}</td>
                  <td>
                    <div className="adm-row">
                      <button className="adm-btn small primary" disabled={busy} onClick={() => run(() => admin.setStatus(m.id, "active"), `${m.business_name} is live`)}>Approve</button>
                      <ReasonButton label="Lock" placeholder="Why (the maker sees this)" danger busy={busy}
                        onConfirm={(r) => run(() => admin.setStatus(m.id, "suspended", r), `${m.business_name} is locked`)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section id="reports" className="adm-panel">
        <h2>Buyer reports</h2>
        {data && data.reports.length === 0 && <p className="adm-empty">No open reports.{data.closedReports ? ` ${data.closedReports} closed.` : ""}</p>}
        {data?.reports.map((r) => <ReportRow key={r.id} r={r} busy={busy} run={run} />)}
      </section>

      <section id="recommendations" className="adm-panel">
        <h2>Makers buyers recommended</h2>
        {data && data.recommendations.length === 0 && <p className="adm-empty">No new recommendations.</p>}
        {data?.recommendations.map((r) => <RecommendationRow key={r.id} r={r} busy={busy} run={run} />)}
      </section>

      <section id="sync" className="adm-panel">
        <h2>Websites not read for more than a day</h2>
        {data && data.sync.length === 0 && <p className="adm-empty">All websites were read in the last day.</p>}
        {data && data.sync.length > 0 && (
          <table className="adm-table cards">
            <thead><tr><th>Maker</th><th>Website</th><th>Last read</th><th /></tr></thead>
            <tbody>
              {data.sync.map((m) => (
                <tr key={m.id}>
                  <td><Link className="name" href={`/admin/maker?id=${m.id}`}>{m.business_name}</Link></td>
                  <td data-label="Website">{m.synced_from}</td>
                  <td data-label="Last read">{shortDate(m.last_synced_at)}</td>
                  <td><button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.resync(m.id), `${m.business_name} will be read again at the next visit to their page`)}>Read again</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="adm-sub adm-pad" style={{ paddingTop: 0 }}>
          A website is read again when someone opens that maker&apos;s page. A site that keeps failing may be down or blocking Asili.
        </p>
      </section>
    </>
  );
}

type Run = (fn: () => Promise<unknown>, done: string) => Promise<void>;

function ReportRow({ r, busy, run }: { r: Report; busy: boolean; run: Run }) {
  const [note, setNote] = useState(r.admin_note ?? "");
  const about = r.products ? `${r.products.name}${r.makers ? ` by ${r.makers.business_name}` : ""}` : r.makers?.business_name;
  return (
    <div className="adm-pad" style={{ borderTop: "1px solid var(--a-line)", display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <strong>{about}</strong>
        <span className="adm-tag">{shortDate(r.created_at)} · {r.status === "open" ? "Open" : "Reviewing"}</span>
      </div>
      <p style={{ margin: 0 }}>{r.reason}</p>
      <div className="adm-row">
        {r.makers && <Link className="adm-tag" href={r.products?.public_id ? `/p/${r.products.public_id}` : `/m/${r.makers.slug}`} target="_blank">See it as a buyer</Link>}
      </div>
      <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the record (what you did)" maxLength={500} aria-label="Note" />
      <div className="adm-row">
        {r.status === "open" && <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.setReport(r.id, "reviewing", note), "Marked as reviewing")}>I&apos;m looking into it</button>}
        <button className="adm-btn small primary" disabled={busy} onClick={() => run(() => admin.setReport(r.id, "actioned", note), "Report closed: acted on")}>Acted on</button>
        <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.setReport(r.id, "dismissed", note), "Report dismissed")}>Dismiss</button>
      </div>
    </div>
  );
}

function RecommendationRow({ r, busy, run }: { r: Recommendation; busy: boolean; run: Run }) {
  const [slug, setSlug] = useState("");
  const link = r.handle_or_link && /^https?:\/\//.test(r.handle_or_link) ? r.handle_or_link : null;
  return (
    <div className="adm-pad" style={{ borderTop: "1px solid var(--a-line)", display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <strong>{r.maker_name}</strong>
        <span className="adm-tag">{shortDate(r.created_at)} · {r.status === "new" ? "New" : "Invited"}</span>
      </div>
      <p style={{ margin: 0 }} className="adm-sub">
        Found on {r.where_found.replace("_", " ")}
        {r.handle_or_link && <> · {link ? <a href={link} target="_blank" rel="noopener noreferrer">{r.handle_or_link}</a> : r.handle_or_link}</>}
        {r.makes.length > 0 && <> · Makes {r.makes.join(", ")}</>}
      </p>
      <div className="adm-row">
        {r.status === "new" && <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.setRecommendation(r.id, "invited"), `${r.maker_name}: marked as invited`)}>I invited them</button>}
        <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Their shop link name, once joined" aria-label="Shop link name" style={{ minWidth: 220 }} />
        <button className="adm-btn small primary" disabled={busy || !slug.trim()} onClick={() => run(() => admin.setRecommendation(r.id, "joined", slug.trim()), `${r.maker_name}: joined`)}>Joined</button>
        <button className="adm-btn small" disabled={busy} onClick={() => run(() => admin.setRecommendation(r.id, "declined"), `${r.maker_name}: declined`)}>Declined</button>
      </div>
    </div>
  );
}
