import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { dbRpc } from "@/lib/db";
import { resizePhoto } from "@/lib/photo-resize";
import { handleUpload } from "@/lib/photo-upload";
import { storePhoto } from "@/lib/photos";

export const runtime = "nodejs";
export const maxDuration = 30;

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** The logged-in person's id, checked with the login service (never taken from the request itself). */
async function userFromLogin(authorization: string): Promise<string | null> {
  try {
    const res = await fetch(`${URL_}/auth/v1/user`, {
      headers: { apikey: KEY!, Authorization: authorization }, cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const id = ((await res.json()) as { id?: unknown }).id;
    return typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// POST (body: the photo, already shrunk on the phone) -> { small, large } addresses of the copies.
export async function POST(req: Request) {
  const token = process.env.ASILI_SYNC_TOKEN;
  if (!URL_ || !KEY || !token || !process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ ok: false, reason: "off", message: "Adding photos isn't switched on here yet." }, { status: 503 });
  }
  try {
    const result = await handleUpload(
      {
        userFromLogin,
        claim: (user) => dbRpc<boolean>("photo_upload_claim", { p_token: token, p_user: user }),
        resize: resizePhoto,
        store: storePhoto,
        newId: randomUUID,
      },
      {
        authorization: req.headers.get("authorization") ?? "",
        contentType: req.headers.get("content-type") ?? "",
        contentLength: Number(req.headers.get("content-length") ?? 0),
        read: async () => new Uint8Array(await req.arrayBuffer()),
      },
    );
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    console.error("photo upload failed:", (e as Error).message?.slice(0, 200));
    return NextResponse.json({ ok: false, reason: "error", message: "Couldn't add the photo just now. Please try again." }, { status: 500 });
  }
}
