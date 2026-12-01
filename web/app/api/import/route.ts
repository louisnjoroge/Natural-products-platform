import { NextResponse } from "next/server";
import { importFromWebsite } from "@/lib/importers/fetch";

export const runtime = "nodejs";
export const maxDuration = 30;

// POST { url, consent: true } -> products found on the maker's website, for review.
// Read-only: nothing is saved here and nothing changes on the maker's site.
export async function POST(req: Request) {
  let body: { url?: unknown; consent?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad_request" }, { status: 400 });
  }
  if (typeof body.url !== "string" || body.url.length > 300) {
    return NextResponse.json({ ok: false, reason: "bad_url" }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json({ ok: false, reason: "no_consent" }, { status: 400 });
  }
  const result = await importFromWebsite(body.url);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

// GET /api/import?url=...&consent=true — same read-only check, handy for testing from a browser.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const url = params.get("url");
  if (!url || url.length > 300) return NextResponse.json({ ok: false, reason: "bad_url" }, { status: 400 });
  if (params.get("consent") !== "true") return NextResponse.json({ ok: false, reason: "no_consent" }, { status: 400 });
  const result = await importFromWebsite(url);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
