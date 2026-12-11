import { NextResponse } from "next/server";
import { importFromWebsite } from "@/lib/importers/fetch";
import { loadReferenceLists } from "@/lib/reference-lists";

export const runtime = "nodejs";
export const maxDuration = 30;

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Only logged-in makers may ask Asili's server to read a website (when the database is connected). */
async function loggedIn(req: Request): Promise<boolean> {
  if (!URL_ || !KEY) return true; // demo mode without a database: nothing to check against
  const auth = req.headers.get("authorization") ?? "";
  if (!/^Bearer [\w.-]+$/.test(auth)) return false;
  try {
    const res = await fetch(`${URL_}/auth/v1/user`, {
      headers: { apikey: KEY, Authorization: auth }, cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// POST { url, consent: true } -> products found on the maker's website, for review.
// Read-only: nothing is saved here and nothing changes on the maker's site.
export async function POST(req: Request) {
  if (!(await loggedIn(req))) return NextResponse.json({ ok: false, reason: "login" }, { status: 401 });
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
  const result = await importFromWebsite(body.url, { concerns: (await loadReferenceLists()).concerns });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
