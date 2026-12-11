import { NextResponse } from "next/server";
import { parseLatLng, parseOsrm, roundForPrivacy, routeUrl, type Route, type TravelMode } from "@/lib/directions";

export const runtime = "nodejs";
export const maxDuration = 15;

// GET /api/route?from=lat,lng&to=lat,lng&mode=car|foot -> route line, time, distance, steps.
// The buyer's location is only used to work out this route: it is not saved or logged by Asili.
// Requests go through our server so the routing service never sees the buyer's phone directly,
// results are cached, and we stay within the free service's fair-use limit (1 request/second).

const cache = new Map<string, { at: number; route: Route }>();
const TTL_MS = 10 * 60 * 1000;
let lastCall = 0;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const raw = parseLatLng(sp.get("from"));
  const from = raw && roundForPrivacy(raw); // even if an older page sends more detail
  const to = parseLatLng(sp.get("to"));
  const mode: TravelMode = sp.get("mode") === "foot" ? "foot" : "car";
  if (!from || !to) return NextResponse.json({ ok: false, reason: "bad_points" }, { status: 400 });

  // ~100 m precision is plenty for a route and keeps the cache useful.
  const key = `${mode}:${from.lat.toFixed(3)},${from.lng.toFixed(3)}:${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json({ ok: true, route: hit.route });

  // Book the next free one-second slot before waiting, so requests arriving together queue up
  // instead of all hitting the free routing server at once.
  const slot = Math.max(Date.now(), lastCall + 1100);
  if (slot - Date.now() > 3000) return NextResponse.json({ ok: false, reason: "busy" }, { status: 503 });
  lastCall = slot;
  if (slot > Date.now()) await new Promise((r) => setTimeout(r, slot - Date.now()));

  try {
    const res = await fetch(routeUrl(mode, from, to), {
      headers: { "User-Agent": "Asili/0.1 (natural-products-platform test app)", Referer: "https://natural-products-platform.vercel.app" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json({ ok: false, reason: "router_unavailable" }, { status: 502 });
    const route = parseOsrm(await res.json(), mode);
    if (!route) return NextResponse.json({ ok: false, reason: "no_route" }, { status: 404 });
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), route });
    return NextResponse.json({ ok: true, route });
  } catch {
    return NextResponse.json({ ok: false, reason: "router_unavailable" }, { status: 502 });
  }
}
