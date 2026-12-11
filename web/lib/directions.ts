// Directions on our own OpenStreetMap map: route line, time, distance and turn-by-turn steps.
// Routes come from an OSRM routing server (free OpenStreetMap routing). The server is set in
// one place (ROUTER_BASE) so it can be swapped for a paid or self-run one at launch.

export type TravelMode = "car" | "foot";
export interface LatLng { lat: number; lng: number }
export interface RouteStep { text: string; distanceM: number }
export interface Route {
  mode: TravelMode;
  distanceM: number;
  durationS: number;
  /** Route line as [lat, lng] points, ready for the map. */
  line: [number, number][];
  steps: RouteStep[];
}

/** Free public OSRM servers run by FOSSGIS (fair use: max 1 request/second, no heavy use). */
export const ROUTER_BASE = process.env.ROUTER_BASE || "https://routing.openstreetmap.de";

/** The buyer's position, rounded to about 100 m before it leaves the phone (privacy notice). */
export function roundForPrivacy(p: LatLng): LatLng {
  return { lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000 };
}

export function routeUrl(mode: TravelMode, from: LatLng, to: LatLng, base = ROUTER_BASE): string {
  const profile = mode === "foot" ? "routed-foot" : "routed-car";
  const pts = `${from.lng.toFixed(5)},${from.lat.toFixed(5)};${to.lng.toFixed(5)},${to.lat.toFixed(5)}`;
  return `${base}/${profile}/route/v1/driving/${pts}?overview=full&geometries=geojson&steps=true`;
}

/** Only places in and around Kenya (keeps the free routing server for what Asili needs). */
export function inServiceArea(p: LatLng): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) && p.lat > -5.5 && p.lat < 5.5 && p.lng > 33 && p.lng < 42.5;
}

export function parseLatLng(s: string | null): LatLng | null {
  const m = (s ?? "").match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const p = { lat: Number(m[1]), lng: Number(m[2]) };
  return inServiceArea(p) ? p : null;
}

interface OsrmManeuver { type?: string; modifier?: string; exit?: number }
interface OsrmStep { name?: string; ref?: string; distance?: number; maneuver?: OsrmManeuver }
interface OsrmResponse {
  code?: string;
  routes?: { distance: number; duration: number; geometry?: { coordinates?: [number, number][] }; legs?: { steps?: OsrmStep[] }[] }[];
}

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** Plain-English instruction for one OSRM step, e.g. "Turn left onto Ngong Road". */
export function stepText(step: OsrmStep): string {
  const road = step.name || step.ref || "";
  const onto = road ? ` onto ${road}` : "";
  const m = step.maneuver ?? {};
  const dir = m.modifier ?? "";
  switch (m.type) {
    case "depart":
      return road ? `Head out on ${road}` : "Start";
    case "arrive":
      return "You have arrived";
    case "roundabout":
    case "rotary":
      return m.exit ? `At the roundabout, take the ${ordinal(m.exit)} exit${onto}` : `Go through the roundabout${onto}`;
    case "exit roundabout":
    case "exit rotary":
      return `Leave the roundabout${onto}`;
    case "merge":
      return `Merge${onto}`;
    case "fork":
      return `Keep ${dir.includes("left") ? "left" : "right"} at the fork${onto}`;
    case "on ramp":
      return `Take the ramp${onto}`;
    case "off ramp":
      return `Take the exit${onto}`;
    case "end of road":
      return `At the end of the road, turn ${dir || "as signed"}${onto}`;
    case "continue":
    case "new name":
      return dir === "uturn" ? `Make a U-turn${onto}` : `Continue${dir && dir !== "straight" ? ` ${dir}` : ""}${onto}`;
    default:
      if (dir === "uturn") return `Make a U-turn${onto}`;
      if (dir === "straight") return `Go straight${onto}`;
      return dir ? `Turn ${dir}${onto}` : `Continue${onto}`;
  }
}

export function parseOsrm(json: unknown, mode: TravelMode): Route | null {
  const r = (json as OsrmResponse)?.routes?.[0];
  if ((json as OsrmResponse)?.code !== "Ok" || !r) return null;
  const line = (r.geometry?.coordinates ?? []).map(([lng, lat]) => [lat, lng] as [number, number]);
  const steps: RouteStep[] = [];
  for (const s of r.legs?.[0]?.steps ?? []) {
    const text = stepText(s);
    const prev = steps[steps.length - 1];
    // "Leave the roundabout" just repeats the exit already given; repeated lines on the same
    // road (OSRM splits roads at junctions) are merged too.
    const t = s.maneuver?.type ?? "";
    if (prev && (text === prev.text || t === "exit roundabout" || t === "exit rotary")) {
      prev.distanceM += s.distance ?? 0;
      continue;
    }
    steps.push({ text, distanceM: s.distance ?? 0 });
  }
  for (const st of steps) st.distanceM = Math.round(st.distanceM);
  return { mode, distanceM: Math.round(r.distance), durationS: Math.round(r.duration), line, steps };
}

export function formatDuration(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`;
}

/** Link that opens the phone's own map app for live navigation (chooser on Android). */
export function phoneMapsLink(to: LatLng & { name?: string }, userAgent: string): string {
  const label = encodeURIComponent(to.name ?? "Destination");
  if (/Android/i.test(userAgent)) return `geo:${to.lat},${to.lng}?q=${to.lat},${to.lng}(${label})`;
  if (/iPhone|iPad|iPod/i.test(userAgent)) return `https://maps.apple.com/?daddr=${to.lat},${to.lng}&q=${label}`;
  return `https://www.openstreetmap.org/directions?route=%3B${to.lat}%2C${to.lng}#map=16/${to.lat}/${to.lng}`;
}
