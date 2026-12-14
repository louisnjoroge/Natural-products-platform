// Anonymous daily counts for Asili's reports: a search word, or a maker's link name, and the day.
// Never who, where or which phone (owner decision, 14 Dec; privacy notice "What Asili counts").
// Fire-and-forget: a failed count never affects the buyer.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export type CountKind = "search" | "search_empty" | "order_tap" | "maker_view";

export async function countEvent(kind: CountKind, key: string): Promise<void> {
  if (!URL_ || !KEY || !key.trim()) return;
  try {
    await fetch(`${URL_}/rest/v1/rpc/count_event`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_kind: kind, p_key: key.slice(0, 60) }),
      keepalive: true,
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // counting is best effort
  }
}
