"use client";
import Link from "next/link";

import { useAdminCounts, useAdminData } from "@/components/admin-shell";
import { admin, ORIGIN_LABEL, shortDate, STATUS_LABEL, type MakerStatus, type Origin } from "@/lib/admin";

export default function AdminOverview() {
  const { counts } = useAdminCounts();
  const { data, error } = useAdminData(async () => {
    const [makers, log] = await Promise.all([admin.makers(), admin.log()]);
    return { makers, log: log.slice(0, 8) };
  });

  const byStatus = new Map<MakerStatus, number>();
  const byOrigin = new Map<Origin, number>();
  let products = 0;
  for (const m of data?.makers ?? []) {
    byStatus.set(m.status, (byStatus.get(m.status) ?? 0) + 1);
    byOrigin.set(m.data_origin, (byOrigin.get(m.data_origin) ?? 0) + 1);
    products += m.products[0]?.count ?? 0;
  }

  const stats = [
    { label: "Shops waiting for approval", n: counts?.pending, href: "/admin/queues#shops" },
    { label: "Open buyer reports", n: counts?.reports, href: "/admin/queues#reports" },
    { label: "New recommendations", n: counts?.recommendations, href: "/admin/queues#recommendations" },
    { label: "Websites not read for a day", n: counts?.sync, href: "/admin/queues#sync" },
  ];

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Overview</h1>
          <p className="adm-sub">{data ? `${data.makers.length} makers · ${products} products listed` : "Loading"}</p>
        </div>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}

      <section className="adm-stats" aria-label="Waiting for you">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`adm-panel adm-stat${s.n ? " due" : ""}`}>
            <b>{s.n ?? "–"}</b>
            <span>{s.label}</span>
          </Link>
        ))}
      </section>

      <div className="adm-grid2">
        <section className="adm-panel">
          <h2>Makers</h2>
          <table className="adm-table">
            <thead><tr><th>Status</th><th className="num">Makers</th></tr></thead>
            <tbody>
              {(["active", "pending", "suspended", "paused", "unclaimed"] as MakerStatus[]).filter((s) => byStatus.get(s)).map((s) => (
                <tr key={s}><td><span className={`adm-dot ${s}`}>{STATUS_LABEL[s]}</span></td><td className="num">{byStatus.get(s)}</td></tr>
              ))}
            </tbody>
          </table>
          <table className="adm-table">
            <thead><tr><th>Label</th><th className="num">Makers</th></tr></thead>
            <tbody>
              {(["live", "test", "sample"] as Origin[]).filter((o) => byOrigin.get(o)).map((o) => (
                <tr key={o}><td>{ORIGIN_LABEL[o]}</td><td className="num">{byOrigin.get(o)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="adm-panel">
          <h2>Latest actions</h2>
          {data && data.log.length === 0 && <p className="adm-empty">Nothing yet. Every admin action will be listed here.</p>}
          <ul className="adm-log" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {data?.log.map((l) => (
              <li key={l.id}><time>{shortDate(l.at)}</time><span><strong>{l.action}</strong> · {l.target}{l.reason ? ` · ${l.reason}` : ""}</span></li>
            ))}
          </ul>
          {data && data.log.length > 0 && <p className="adm-pad" style={{ paddingTop: 8 }}><Link href="/admin/log" style={{ color: "var(--forest)", fontWeight: 500 }}>Full log</Link></p>}
        </section>
      </div>
    </>
  );
}
