"use client";
import { useEffect, useState } from "react";

import { useAction, useAdminData } from "@/components/admin-shell";
import { admin, splitWords } from "@/lib/admin";

type Concern = { slug: string; name: string; synonyms: string[] | null; see_doctor_note: boolean };
type Area = { id: number; name: string; city: string; lat: number; lng: number };
type Run = (fn: () => Promise<unknown>, done: string) => Promise<void>;

export default function AdminSettings() {
  const { data, error, reload } = useAdminData(async () => {
    const [shelves, concerns, areas, makers, flags] = await Promise.all([
      admin.categories(), admin.concerns(), admin.areas(), admin.makers(), admin.flags(),
    ]);
    const makersPerArea = new Map<number, number>();
    for (const m of makers) makersPerArea.set(m.area_id, (makersPerArea.get(m.area_id) ?? 0) + 1);
    return { shelves, concerns, areas, makersPerArea, flags };
  });
  const { busy, run, Message } = useAction(reload);

  return (
    <>
      <header className="adm-head">
        <div><h1>Settings</h1><p className="adm-sub">Buyers see changes within about 10 minutes. Every change is in the log.</p></div>
      </header>
      {error && <p className="adm-msg err" role="alert">{error}</p>}
      <Message />

      <section className="adm-panel">
        <h2>Shelves buyers see</h2>
        <p className="adm-pad adm-sub" style={{ margin: 0 }}>
          A hidden shelf&apos;s products stay listed and keep updating; buyers just don&apos;t see them.
        </p>
        <table className="adm-table">
          <thead><tr><th>Shelf</th><th>Shown to buyers</th></tr></thead>
          <tbody>
            {data?.shelves.map((c) => (
              <tr key={c.slug}>
                <td>{c.name}</td>
                <td>
                  <label className="adm-row" style={{ gap: 8 }}>
                    <input type="checkbox" checked={c.shown} disabled={busy}
                      onChange={(e) => run(() => admin.setShelfShown(c.slug, e.target.checked), `${c.name}: ${e.target.checked ? "shown" : "hidden"}`)} />
                    {c.shown ? "Shown" : "Hidden"}
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="adm-panel">
        <h2>Concerns</h2>
        <p className="adm-pad adm-sub" style={{ margin: 0 }}>
          What buyers search for when they know the problem, not the product. Add the everyday, Swahili and Sheng words
          people use, separated by commas. Tick &ldquo;see a doctor&rdquo; for concerns that can be a sign of something serious.
        </p>
        <ConcernForm key="new" busy={busy} run={run} />
        {data?.concerns.map((c) => <ConcernForm key={c.slug} concern={c} busy={busy} run={run} />)}
      </section>

      <section className="adm-panel">
        <h2>Areas</h2>
        <p className="adm-pad adm-sub" style={{ margin: 0 }}>
          Towns and neighbourhoods makers can choose. Moving an area&apos;s map point doesn&apos;t move makers already in it;
          fix those on the maker&apos;s page.
        </p>
        <AreaForm key="new" busy={busy} run={run} />
        <table className="adm-table cards">
          <thead><tr><th>Area</th><th>Town or city</th><th className="num">Makers</th><th>Map point</th><th /></tr></thead>
          <tbody>
            {data?.areas.map((a) => <AreaRow key={a.id} a={a} makers={data.makersPerArea.get(a.id) ?? 0} busy={busy} run={run} />)}
          </tbody>
        </table>
      </section>

      <section className="adm-panel">
        <h2>Feature switches</h2>
        {data?.flags.map((f) => (
          <div key={f.key} className="adm-pad adm-row" style={{ justifyContent: "space-between", borderTop: "1px solid var(--a-line)" }}>
            <span><strong style={{ fontWeight: 500 }}>{f.key === "get_it_for_me" ? "Get it for me" : f.key}</strong>
              <span className="adm-tag"> · {f.enabled ? "On" : "Off"}</span></span>
            <span className="adm-tag">
              {f.key === "get_it_for_me" ? "Locked off: only a placeholder so far. It can be switched on once it's built." : f.note}
            </span>
          </div>
        ))}
      </section>
    </>
  );
}

function ConcernForm({ concern, busy, run }: { concern?: Concern; busy: boolean; run: Run }) {
  const [name, setName] = useState(concern?.name ?? "");
  const [words, setWords] = useState((concern?.synonyms ?? []).join(", "));
  const [doctor, setDoctor] = useState(concern?.see_doctor_note ?? false);
  useEffect(() => {
    setName(concern?.name ?? ""); setWords((concern?.synonyms ?? []).join(", ")); setDoctor(concern?.see_doctor_note ?? false);
  }, [concern]);
  const changed = !concern || name !== concern.name || words !== (concern.synonyms ?? []).join(", ") || doctor !== concern.see_doctor_note;

  return (
    <form className="adm-pad" style={{ borderTop: "1px solid var(--a-line)", display: "flex", flexDirection: "column", gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => admin.saveConcern(concern?.slug ?? null, name, splitWords(words), doctor), concern ? `${name} saved` : `${name} added`)
          .then(() => { if (!concern) { setName(""); setWords(""); setDoctor(false); } });
      }}>
      {!concern && <strong style={{ fontWeight: 500 }}>Add a concern</strong>}
      <div className="adm-row" style={{ flexWrap: "wrap" }}>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Sunburn" aria-label="Concern name" maxLength={60} style={{ minWidth: 200 }} />
        <label className="adm-row" style={{ gap: 6 }}><input type="checkbox" checked={doctor} onChange={(e) => setDoctor(e.target.checked)} /> See a doctor note</label>
      </div>
      <textarea value={words} onChange={(e) => setWords(e.target.value)} rows={2} aria-label="Words buyers use"
        placeholder="Words buyers use, e.g. sunburn, burnt skin, ngozi kuungua" />
      <div><button className="adm-btn small primary" type="submit" disabled={busy || !changed || name.trim().length < 2}>{concern ? "Save" : "Add concern"}</button></div>
    </form>
  );
}

function AreaForm({ busy, run }: { busy: boolean; run: Run }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const ok = name.trim().length >= 2 && city.trim().length >= 2 && lat !== "" && lng !== "" && !isNaN(Number(lat)) && !isNaN(Number(lng));
  return (
    <form className="adm-pad" style={{ borderTop: "1px solid var(--a-line)", display: "flex", flexDirection: "column", gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => admin.saveArea(null, name, city, Number(lat), Number(lng)), `${name} added`)
          .then(() => { setName(""); setCity(""); setLat(""); setLng(""); });
      }}>
      <strong style={{ fontWeight: 500 }}>Add an area</strong>
      <div className="adm-row" style={{ flexWrap: "wrap" }}>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Area, e.g. Thika Town" aria-label="Area name" maxLength={60} />
        <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Town or city, e.g. Thika" aria-label="Town or city" maxLength={60} />
        <input type="text" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude, e.g. -1.033" aria-label="Latitude" style={{ width: 150 }} />
        <input type="text" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude, e.g. 37.069" aria-label="Longitude" style={{ width: 150 }} />
        <button className="adm-btn small primary" type="submit" disabled={busy || !ok}>Add area</button>
      </div>
      <p className="adm-sub" style={{ margin: 0 }}>Tip: in a map app, press and hold the centre of the area to copy its two numbers.</p>
    </form>
  );
}

function AreaRow({ a, makers, busy, run }: { a: Area; makers: number; busy: boolean; run: Run }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(a.name);
  const [city, setCity] = useState(a.city);
  const [lat, setLat] = useState(String(a.lat));
  const [lng, setLng] = useState(String(a.lng));
  if (!editing) {
    return (
      <tr>
        <td>{a.name}</td>
        <td data-label="Town or city">{a.city}</td>
        <td className="num" data-label="Makers">{makers}</td>
        <td data-label="Map point" className="adm-tag">{Number(a.lat).toFixed(4)}, {Number(a.lng).toFixed(4)}</td>
        <td><button className="adm-btn small" onClick={() => setEditing(true)}>Edit</button></td>
      </tr>
    );
  }
  return (
    <tr>
      <td colSpan={5}>
        <form className="adm-row" style={{ flexWrap: "wrap" }}
          onSubmit={(e) => { e.preventDefault(); void run(() => admin.saveArea(a.id, name, city, Number(lat), Number(lng)), `${name} saved`).then(() => setEditing(false)); }}>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} aria-label="Area name" maxLength={60} />
          <input type="text" value={city} onChange={(e) => setCity(e.target.value)} aria-label="Town or city" maxLength={60} />
          <input type="text" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} aria-label="Latitude" style={{ width: 130 }} />
          <input type="text" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} aria-label="Longitude" style={{ width: 130 }} />
          <button className="adm-btn small primary" type="submit" disabled={busy}>Save</button>
          <button className="adm-btn small" type="button" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      </td>
    </tr>
  );
}
