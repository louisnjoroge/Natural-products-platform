// Calls to the database's web API as the logged-in person (maker or admin). Uses only the public
// key plus the person's own login; row-level security and the database functions decide the rest.
import { accessToken } from "./auth";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function rest<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: KEY!,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw Object.assign(new Error(String(j.message ?? `Couldn't save (${res.status}).`)), { code: String(j.code ?? res.status) });
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Call a database function as the logged-in person. */
export const rpc = <T>(fn: string, args: Record<string, unknown> = {}) => rest<T>(`rpc/${fn}`, { method: "POST", body: args });
