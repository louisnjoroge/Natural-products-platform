"use client";
// Pickup points & shops on our OpenStreetMap map, with in-app directions:
// tap "Directions" -> route line from the buyer to the place, time, distance and turn-by-turn steps.
// Uses the phone's location only when the buyer allows it; otherwise starts from their chosen area.
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { formatDistance, formatDuration, phoneMapsLink, type LatLng, type Route, type TravelMode, roundForPrivacy } from "@/lib/directions";
import type { MakerLocation } from "@/lib/types";

type Start = LatLng & { label: string; exact: boolean };
type State =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "loading"; start: Start }
  | { kind: "route"; start: Start; route: Route }
  | { kind: "error"; message: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function getPosition(): Promise<LatLng | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      // Rounded to about 100 m on the phone: a route doesn't need more, and nothing finer is ever sent.
      (p) => resolve(roundForPrivacy({ lat: p.coords.latitude, lng: p.coords.longitude })),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  });
}

export function DirectionsMap({ locations, fallback, brandColor = "#1E5B3F", height = 220 }: {
  locations: MakerLocation[];
  /** Where to start if the buyer doesn't share their location (their chosen area). */
  fallback: LatLng & { name: string };
  brandColor?: string;
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const routeLayer = useRef<import("leaflet").LayerGroup | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [mode, setMode] = useState<TravelMode>("car");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [showSteps, setShowSteps] = useState(false);
  const startRef = useRef<Start | null>(null);

  // Map with a pin for each pickup point / shop
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      LRef.current = L;
      const map = L.map(box.current, { zoomControl: true }).setView([locations[0].lat, locations[0].lng], 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://www.openstreetmap.org/fixthemap">Fix the map</a>',
      }).addTo(map);
      locations.forEach((l) => {
        const icon = L.divIcon({ className: "map-pin", html: `<span>${l.kind === "shop" ? "Shop" : "Pickup"}</span>`, iconAnchor: [24, 14] });
        L.marker([l.lat, l.lng], { icon, title: l.name }).addTo(map).bindPopup(`<strong>${esc(l.name)}</strong><br/>${esc(l.address)}`);
      });
      if (locations.length > 1) map.fitBounds(L.latLngBounds(locations.map((l) => [l.lat, l.lng] as [number, number])), { padding: [40, 40], maxZoom: 15 });
      routeLayer.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [locations]);

  async function directions(i: number, m: TravelMode = mode) {
    setTarget(i);
    setShowSteps(false);
    const to = locations[i];
    let start = startRef.current;
    if (!start) {
      setState({ kind: "locating" });
      const here = await getPosition();
      start = here
        ? { ...here, label: "Your location", exact: true }
        : { lat: fallback.lat, lng: fallback.lng, label: fallback.name, exact: false };
      startRef.current = start;
    }
    setState({ kind: "loading", start });
    try {
      const qs = new URLSearchParams({ from: `${start.lat},${start.lng}`, to: `${to.lat},${to.lng}`, mode: m });
      const res = await fetch(`/api/route?${qs}`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.reason);
      const route = data.route as Route;
      setState({ kind: "route", start, route });
      draw(route, start, to);
    } catch {
      setState({ kind: "error", message: "We couldn't get directions right now. You can open this place in your phone's map app instead." });
    }
  }

  function draw(route: Route, start: Start, to: MakerLocation) {
    const L = LRef.current, map = mapRef.current, layer = routeLayer.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    const line = L.polyline(route.line, { color: brandColor, weight: 6, opacity: 0.85, dashArray: route.mode === "foot" ? "2 10" : undefined, lineCap: "round" });
    line.addTo(layer);
    L.circleMarker([start.lat, start.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#2563EB", fillOpacity: 1 })
      .addTo(layer).bindTooltip(start.label);
    map.fitBounds(line.getBounds().extend([to.lat, to.lng]), { padding: [30, 30] });
  }

  function clear() {
    routeLayer.current?.clearLayers();
    setState({ kind: "idle" });
    setTarget(null);
  }

  const t = target !== null ? locations[target] : null;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div ref={box} role="region" aria-label="Map of pickup points and shops" style={{ height, width: "100%", borderRadius: 16, overflow: "hidden", background: "#E8ECE3" }} />

      {t && state.kind !== "idle" && (
        <div className="card stack" style={{ gap: 8 }} aria-live="polite">
          <div className="row between">
            <strong className="small">To {t.name}</strong>
            <button className="chip" onClick={clear} aria-label="Close directions">✕</button>
          </div>
          <nav className="toggle" aria-label="How are you travelling?">
            {(["car", "foot"] as const).map((m) => (
              <a key={m} href="#" aria-current={mode === m} onClick={(e) => { e.preventDefault(); setMode(m); directions(target!, m); }}>
                {m === "car" ? "Drive" : "Walk"}
              </a>
            ))}
          </nav>
          {state.kind === "locating" && <p className="small muted">Finding where you are…</p>}
          {state.kind === "loading" && <p className="small muted">Getting directions…</p>}
          {state.kind === "error" && <p className="small">{state.message}</p>}
          {state.kind === "route" && (
            <>
              <p style={{ margin: 0 }}><strong style={{ fontSize: 20 }}>{formatDuration(state.route.durationS)}</strong> <span className="small muted">· {formatDistance(state.route.distanceM)}</span></p>
              <p className="tiny" style={{ margin: 0 }}>
                From {state.start.label}{state.start.exact ? "" : " (approximate — allow location for exact directions)"}. Times are estimates; matatu routes aren&apos;t included.
              </p>
              <button className="btn secondary block" onClick={() => setShowSteps((s) => !s)} aria-expanded={showSteps}>
                {showSteps ? "Hide steps" : `Show ${state.route.steps.length} steps`}
              </button>
              {showSteps && (
                <ol className="small" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
                  {state.route.steps.map((s, i) => (
                    <li key={i}>{s.text}{s.distanceM > 0 && i < state.route.steps.length - 1 ? <span className="tiny"> · {formatDistance(s.distanceM)}</span> : null}</li>
                  ))}
                </ol>
              )}
            </>
          )}
          <a className="btn secondary block" href={phoneMapsLink({ lat: t.lat, lng: t.lng, name: t.name }, ua)} rel="noopener" target="_blank">
            Navigate in my phone&apos;s map app
          </a>
          <p className="tiny" style={{ margin: 0 }}>Routes © OpenStreetMap contributors, routing by FOSSGIS.</p>
        </div>
      )}

      {locations.map((l, i) => (
        <div key={l.name} className="card row between" style={{ gap: 8 }}>
          <div className="stack" style={{ gap: 2, minWidth: 0 }}>
            <strong className="small">{l.kind === "shop" ? "Shop" : "Pickup point"}: {l.name}</strong>
            <span className="tiny">{l.address} · {l.area}{l.hours ? ` · ${l.hours}` : ""}</span>
          </div>
          <button className="btn primary" style={{ background: brandColor, minHeight: 40, flex: "0 0 auto" }} onClick={() => directions(i)} disabled={state.kind === "locating" || state.kind === "loading"}>
            Directions
          </button>
        </div>
      ))}
    </div>
  );
}
