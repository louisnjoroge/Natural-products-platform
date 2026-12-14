"use client";
import Link from "next/link";
import { useState } from "react";

import { useAdminData } from "@/components/admin-shell";
import { admin, ORIGIN_LABEL, shortDate, STATUS_LABEL, syncProblem, type MakerStatus, type Origin } from "@/lib/admin";

export default function AdminMakers() {
  const { data, error } = useAdminData(() => admin.makers());
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"" | MakerStatus>("");
  const [origin, setOrigin] = useState<"" | Origin>("");

  const q = text.trim().toLowerCase();
  const rows = (data ?? []).filter((m) =>
    (!q || m.business_name.toLowerCase().includes(q) || m.slug.includes(q) || (m.areas?.name ?? "").toLowerCase().includes(q))
    && (!status || m.status === status) && (!origin || m.data_origin === origin));

  return (
    <>
      <header className="adm-head">
        <div><h1>Makers</h1><p className="adm-sub">{data ? `${rows.length} of ${data.length}` : "Loading"}</p></div>
        <div className="adm-filters">
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name or area" aria-label="Search makers" />
          <select value={status} onChange={(e) => setStatus(e.target.value as MakerStatus | "")} aria-label="Status">
            <option value="">Any status</option>
            {(["active", "pending", "suspended"] as MakerStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select value={origin} onChange={(e) => setOrigin(e.target.value as Origin | "")} aria-label="Label">
            <option value="">Any label</option>
            {(["live", "test", "sample"] as Origin[]).map((o) => <option key={o} value={o}>{ORIGIN_LABEL[o]}</option>)}
          </select>
        </div>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}

      <section className="adm-panel" style={{ overflowX: "auto" }}>
        <table className="adm-table cards">
          <thead>
            <tr><th>Maker</th><th>Status</th><th>Label</th><th>Area</th><th className="num">Products</th><th>Website last read</th><th>Verified</th></tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td><Link className="name" href={`/admin/maker?id=${m.id}`}>{m.business_name}</Link><div className="adm-tag">{m.slug}</div></td>
                <td data-label="Status"><span className={`adm-dot ${m.status}`}>{STATUS_LABEL[m.status]}</span></td>
                <td data-label="Label">{ORIGIN_LABEL[m.data_origin]}</td>
                <td data-label="Area">{m.areas?.name}{m.delivers_countrywide ? <div className="adm-tag">Delivers countrywide</div> : null}</td>
                <td className="num" data-label="Products">{m.products[0]?.count ?? 0}</td>
                <td data-label="Website last read">
                  {m.synced_from ? <span className={syncProblem(m) ? "adm-tag warn" : undefined}>{shortDate(m.last_synced_at)}</span> : <span className="adm-tag">No website</span>}
                </td>
                <td data-label="Verified">{m.verified_at ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && rows.length === 0 && <p className="adm-empty">No makers match.</p>}
      </section>
    </>
  );
}
