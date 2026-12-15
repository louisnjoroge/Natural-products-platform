"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { useAdminData } from "@/components/admin-shell";
import { admin, syncProblem } from "@/lib/admin";
import { fillDays, makersMissingPhotos, newMakersPerWeek, shelfSummary } from "@/lib/reports";

const PERIODS = [7, 30, 90] as const;
const num = (n: number) => n.toLocaleString("en-KE");

export default function AdminReports() {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const { data, error } = useAdminData(async () => {
    const [totals, words, nothing, concerns, perMaker, makers, products, recs] = await Promise.all([
      admin.searchTotals(days), admin.topSearches(days, "search"), admin.topSearches(days, "search_empty"),
      admin.concernSearches(days), admin.makerCounts(days), admin.makers(), admin.reportProducts(), admin.recommendations(),
    ]);
    return { totals, words, nothing, concerns, perMaker, makers, products, recs };
  }, [days]);

  const series = data ? fillDays(data.totals.map((t) => ({ ...t, searches: Number(t.searches), found_nothing: Number(t.found_nothing) })), days,
    (day) => ({ day, searches: 0, found_nothing: 0 })) : [];
  const totalSearches = series.reduce((s, d) => s + d.searches, 0);
  const totalNothing = series.reduce((s, d) => s + d.found_nothing, 0);
  const totalTaps = (data?.perMaker ?? []).reduce((s, m) => s + Number(m.order_taps), 0);
  const nameOf = new Map((data?.makers ?? []).map((m) => [m.slug, m]));
  const shelves = data ? shelfSummary(data.products, data.makers) : [];
  const noPhotos = data ? makersMissingPhotos(data.products, data.makers) : [];
  const weeks = data ? newMakersPerWeek(data.makers, 8) : [];
  const recJoined = (data?.recs ?? []).filter((r) => r.status === "joined").length;

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Reports</h1>
          <p className="adm-sub">Counts only, never who. Words and concerns searched fewer than 5 times are never shown.</p>
        </div>
        <div className="adm-row" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p} className={`adm-btn small${p === days ? " primary" : ""}`} aria-pressed={p === days} onClick={() => setDays(p)}>
              Last {p} days
            </button>
          ))}
        </div>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}

      <section className="adm-stats" aria-label="Headline numbers">
        <div className="adm-panel adm-stat"><b>{data ? num(totalSearches) : "–"}</b><span>Searches</span></div>
        <div className={`adm-panel adm-stat${totalNothing ? " due" : ""}`}><b>{data ? num(totalNothing) : "–"}</b><span>Searches that found nothing</span></div>
        <div className="adm-panel adm-stat"><b>{data ? num(totalTaps) : "–"}</b><span>WhatsApp orders sent</span></div>
        <div className="adm-panel adm-stat"><b>{data ? `${recJoined} of ${data.recs.length}` : "–"}</b><span>Recommended makers who joined</span></div>
      </section>

      <section className="adm-panel">
        <h2>Searches per day</h2>
        <div className="adm-pad"><SearchChart days={series} /></div>
      </section>

      <div className="adm-grid2">
        <WordTable title="What buyers searched for" rows={data?.words} empty="No word searched 5 times or more yet." />
        <WordTable title="Searches that found nothing" rows={data?.nothing}
          note="The best list for deciding which makers to invite next."
          empty="No word that found nothing was searched 5 times or more." />
      </div>

      <div className="adm-grid2">
        <section className="adm-panel">
          <h2>Concerns buyers searched for</h2>
          <Table head={["Concern", "Searches"]} rows={(data?.concerns ?? []).map((c) => [c.concern, num(Number(c.searches))])}
            empty="No concern searched 5 times or more yet." />
        </section>
        <section className="adm-panel">
          <h2>Orders sent and page visits per maker</h2>
          <p className="adm-pad adm-sub" style={{ margin: 0 }}>
            &ldquo;Orders sent&rdquo; counts taps on Order on WhatsApp. Asili never sees whether the sale happened.
          </p>
          <Table head={["Maker", "Orders sent", "Page visits"]}
            rows={(data?.perMaker ?? []).map((m) => [nameOf.get(m.maker_slug)?.business_name ?? m.maker_slug, num(Number(m.order_taps)), num(Number(m.page_visits))])}
            empty="Nothing counted yet." />
        </section>
      </div>

      <section className="adm-panel" style={{ overflowX: "auto" }}>
        <h2>Shelves</h2>
        <table className="adm-table cards">
          <thead>
            <tr><th>Shelf</th><th className="num">Listed</th><th className="num">Buyers can see</th>
              <th className="num">Waiting for maker&apos;s OK</th><th className="num">Hidden by maker</th>
              <th className="num">Gone from website</th><th className="num">Hidden by Asili</th></tr>
          </thead>
          <tbody>
            {shelves.map((r) => (
              <tr key={r.slug}>
                <td>{r.name}{!r.shelfShown && <div className="adm-tag">Hidden shelf</div>}</td>
                <td className="num" data-label="Listed">{num(r.listed)}</td>
                <td className="num" data-label="Buyers can see">{num(r.seenByBuyers)}</td>
                <td className="num" data-label="Waiting for maker's OK">{num(r.hidden.awaiting_approval)}</td>
                <td className="num" data-label="Hidden by maker">{num(r.hidden.maker_hidden)}</td>
                <td className="num" data-label="Gone from website">{num(r.hidden.not_on_site)}</td>
                <td className="num" data-label="Hidden by Asili">{num(r.hidden.admin_hidden)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="adm-grid2">
        <section className="adm-panel">
          <h2>Makers with few photos</h2>
          <p className="adm-pad adm-sub" style={{ margin: 0 }}>More than half their products have no photo, so they rarely appear in featured picks.</p>
          <Table head={["Maker", "Without photo"]}
            rows={noPhotos.map((m) => [<Link key={m.maker.id} href={`/admin/maker?id=${m.maker.id}`}>{m.maker.business_name}</Link>, `${m.withoutPhoto} of ${m.published}`])}
            empty="Every live maker has photos on most products." />
        </section>
        <section className="adm-panel">
          <h2>New makers per week</h2>
          <Table head={["Week starting", "New makers"]}
            rows={weeks.slice().reverse().map((w) => [new Date(`${w.week}T00:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "short", timeZone: "UTC" }), num(w.makers)])}
            empty="" />
          <p className="adm-pad adm-sub" style={{ margin: 0 }}>
            Websites not read for more than a day: {data ? data.makers.filter((m) => syncProblem(m)).length : "–"}.
            {" "}<Link href="/admin/queues#sync">See them</Link>
          </p>
        </section>
      </div>
    </>
  );
}

function WordTable({ title, rows, empty, note }: { title: string; rows?: { word: string; searches: number }[]; empty: string; note?: string }) {
  return (
    <section className="adm-panel">
      <h2>{title}</h2>
      {note && <p className="adm-pad adm-sub" style={{ margin: 0 }}>{note}</p>}
      <Table head={["Words", "Searches"]} rows={(rows ?? []).map((r) => [r.word, num(Number(r.searches))])} empty={empty} />
    </section>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (rows.length === 0) return empty ? <p className="adm-empty">{empty}</p> : null;
  return (
    <table className="adm-table">
      <thead><tr>{head.map((h, i) => <th key={h} className={i > 0 ? "num" : undefined}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j > 0 ? "num" : undefined}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

/** One series: searches per day. Thin bars, rounded top, faint grid; hover or focus a bar for its numbers. */
function SearchChart({ days }: { days: { day: string; searches: number; found_nothing: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (days.length === 0) return <p className="adm-empty">Loading</p>;
  const max = Math.max(4, ...days.map((d) => d.searches));
  const top = Math.ceil(max / 4) * 4;
  const W = 720, H = 180, L = 32, B = 22, plotW = W - L - 8, plotH = H - B - 8;
  const step = plotW / days.length;
  const bar = Math.max(2, Math.min(18, step - 2));
  const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "short", timeZone: "UTC" });
  const tickEvery = Math.ceil(days.length / 6);
  const h = hover !== null ? days[hover] : null;
  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Searches per day, ${label(days[0].day)} to ${label(days[days.length - 1].day)}`}
        style={{ display: "block", overflow: "visible" }} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((f) => {
          const y = 8 + plotH - f * plotH;
          return (
            <g key={f}>
              <line x1={L} x2={W - 8} y1={y} y2={y} stroke="rgba(23,36,28,.08)" />
              <text x={L - 6} y={y + 4} textAnchor="end" fontSize="11" fill="var(--a-muted)">{num(top * f)}</text>
            </g>
          );
        })}
        {days.map((d, i) => {
          const hgt = (d.searches / top) * plotH;
          const x = L + i * step + (step - bar) / 2;
          const y = 8 + plotH - hgt;
          const r = Math.min(4, bar / 2, hgt);
          return (
            <g key={d.day}>
              <rect x={L + i * step} y={8} width={step} height={plotH} fill="transparent" tabIndex={0}
                aria-label={`${label(d.day)}: ${d.searches} searches, ${d.found_nothing} found nothing`}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} />
              {hgt > 0 && (
                <path pointerEvents="none" fill="var(--forest)" opacity={hover === null || hover === i ? 1 : 0.55}
                  d={`M${x},${8 + plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + bar - r} Q${x + bar},${y} ${x + bar},${y + r} V${8 + plotH} Z`} />
              )}
              {i % tickEvery === 0 && <text x={L + i * step + step / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--a-muted)">{label(d.day)}</text>}
            </g>
          );
        })}
      </svg>
      {h && hover !== null && (
        <div role="status" className="adm-panel" style={{ position: "absolute", top: 0, left: `${Math.min(80, ((L + hover * step) / W) * 100)}%`,
          padding: "6px 10px", fontSize: 12, pointerEvents: "none", whiteSpace: "nowrap" }}>
          <strong style={{ fontWeight: 500 }}>{label(h.day)}</strong> · {num(h.searches)} searches · {num(h.found_nothing)} found nothing
        </div>
      )}
    </div>
  );
}
