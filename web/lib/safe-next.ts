// Where to go after logging in. Only pages on Asili itself: "//other.site", "/\other.site",
// "https://…" and anything odd fall back to the maker's shop page, so a login link can't send
// a maker to a look-alike site.
export function safeNext(raw: string | null | undefined, fallback = "/sell"): string {
  if (!raw || raw.length > 500 || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;
  try {
    const base = "https://asili.invalid";
    const u = new URL(raw, base);
    if (u.origin !== base) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
