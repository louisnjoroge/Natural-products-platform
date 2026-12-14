"use client";
import Link from "next/link";
import { useState } from "react";

import { useAdminData } from "@/components/admin-shell";
import { admin, shortDate, type LogLine } from "@/lib/admin";

/** "status: pending → active" for the fields an action changed. */
function change(l: LogLine): string {
  const after = l.after ?? {};
  return Object.keys(after)
    .filter((k) => k !== "checks")
    .map((k) => `${k.replace(/_/g, " ")}: ${l.before && k in l.before ? `${String(l.before[k])} → ` : ""}${String(after[k])}`)
    .join(" · ");
}

export default function AdminLog() {
  const { data, error } = useAdminData(() => admin.log());
  const [action, setAction] = useState("");
  const actions = [...new Set((data ?? []).map((l) => l.action))].sort();
  const rows = (data ?? []).filter((l) => !action || l.action === action);

  return (
    <>
      <header className="adm-head">
        <div><h1>Log</h1><p className="adm-sub">Every admin action, newest first. Nobody can change or delete a line.</p></div>
        <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action">
          <option value="">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}
      <section className="adm-panel" style={{ overflowX: "auto" }}>
        <table className="adm-table cards">
          <thead><tr><th>When</th><th>Action</th><th>About</th><th>Change</th><th>Why</th></tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id}>
                <td style={{ whiteSpace: "nowrap" }}>{shortDate(l.at)}</td>
                <td data-label="Action"><strong style={{ fontWeight: 500 }}>{l.action}</strong></td>
                <td data-label="About">{l.maker_id ? <Link href={`/admin/maker?id=${l.maker_id}`}>{l.target}</Link> : l.target}</td>
                <td data-label="Change" className="adm-tag">{change(l)}</td>
                <td data-label="Why">{l.reason ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && rows.length === 0 && <p className="adm-empty">Nothing yet.</p>}
      </section>
    </>
  );
}
