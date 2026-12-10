"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { getAreas } from "@/lib/data";
import { store } from "@/lib/maker-store";
import type { MakerLocation } from "@/lib/types";

const on = { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" };

export default function Locations() {
  const router = useRouter();
  const { ready, session, shop, refresh } = useDemo();
  const [kind, setKind] = useState<"pickup" | "shop">("pickup");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState(getAreas()[0].name);
  const [hours, setHours] = useState("");
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login?next=/sell/locations");
    else if (!shop) router.replace("/sell/start");
    else setArea((a) => (a === getAreas()[0].name ? shop.area : a));
  }, [ready, session, shop, router]);

  if (!ready || !session || !shop) return <main className="page"><p className="muted">Loading…</p></main>;
  const list = shop.locations ?? [];
  const save = async (locations: MakerLocation[]) => {
    try { await store.saveLocations(locations); await refresh(); } catch (err) { setMsg((err as Error).message); }
  };

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Pickup points &amp; shops</h1>
      <DemoBanner />
      <p className="small muted">These are public places, so buyers see them on the map. Your home stays private: buyers only ever see your area.</p>

      {list.map((l, i) => (
        <div key={`${l.name}-${i}`} className="card row between">
          <span className="stack" style={{ gap: 2 }}>
            <strong className="small">{l.kind === "shop" ? "Shop" : "Pickup point"}: {l.name}</strong>
            <span className="tiny">{l.address} · {l.area}{l.hours ? ` · ${l.hours}` : ""}</span>
          </span>
          <button className="btn secondary" style={{ minHeight: 34, fontSize: 12 }} onClick={() => save(list.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}

      <form
        className="card stack"
        style={{ gap: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim().length < 2) return setMsg("Give it a name buyers will recognise.");
          const a = getAreas().find((x) => x.name === area)!;
          const p = point ?? { lat: a.lat, lng: a.lng };
          save([...list, { kind, name: name.trim(), address: address.trim(), area, hours: hours.trim() || undefined, lat: p.lat, lng: p.lng }]);
          setName(""); setAddress(""); setHours(""); setPoint(null); setMsg("Added.");
        }}
      >
        <strong>Add a place</strong>
        <div className="row">
          <button type="button" className="chip" aria-pressed={kind === "pickup"} onClick={() => setKind("pickup")} style={kind === "pickup" ? on : undefined}>Pickup point</button>
          <button type="button" className="chip" aria-pressed={kind === "shop"} onClick={() => setKind("shop")} style={kind === "shop" ? on : undefined}>Physical shop</button>
        </div>
        <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "shop" ? "e.g. Our Nakuru shop" : "e.g. Town centre pickup"} /></label>
        <label className="field">Address or landmark<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building, street, floor" /></label>
        <label className="field">
          Area
          <select className="select" style={{ height: 46 }} value={area} onChange={(e) => setArea(e.target.value)}>
            {[...new Set(getAreas().map((a) => a.city))].map((city) => (
              <optgroup key={city} label={city}>{getAreas().filter((a) => a.city === city).map((a) => <option key={a.name}>{a.name}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <label className="field">Opening hours (optional)<input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Mon–Sat 9am–6pm" /></label>
        <button
          type="button"
          className="btn secondary"
          onClick={() => {
            if (!navigator.geolocation) return setMsg("Your phone can't share location here; we'll use the area centre.");
            setMsg("Finding your location…");
            navigator.geolocation.getCurrentPosition(
              (pos) => { setPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setMsg("Location set. Only use this while you're at the shop or pickup point."); },
              () => setMsg("Couldn't get your location; we'll use the area centre."),
              { enableHighAccuracy: true, timeout: 10000 },
            );
          }}
        >
          {point ? "Location set ✓" : "I'm here now: use my location"}
        </button>
        {msg && <p className="tiny" role="status">{msg}</p>}
        <button className="btn primary block" type="submit">Add this place</button>
      </form>
    </main>
  );
}
