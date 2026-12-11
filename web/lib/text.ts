// Safe text handling for text that comes from outside (makers' websites, the phone's storage).
// Written without newer regex features so it runs on older Android browsers.

/** Replaces broken emoji halves (lone surrogates) with "�" and drops invisible control characters. */
export function cleanText(input: unknown): string {
  const s = typeof input === "string" ? input : input == null ? "" : String(input);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { out += s[i] + s[i + 1]; i++; } else out += "�";
    } else if (c >= 0xdc00 && c <= 0xdfff) out += "�";
    else if (c < 0x20 && c !== 0x0a && c !== 0x09) continue; // keep line breaks and tabs
    else if (c === 0x7f) continue;
    else out += s[i];
  }
  return out;
}

/** First n characters, never cutting an emoji in half. */
export function clip(s: string, n: number): string {
  const chars = Array.from(cleanText(s));
  return chars.length > n ? chars.slice(0, n).join("") : chars.join("");
}

/** A website a maker typed ("www.shop.co.ke", "shop.co.ke/") as a working link, or undefined if it isn't one. */
export function siteUrl(u: unknown): string | undefined {
  if (typeof u !== "string" || !u.trim()) return undefined;
  const t = u.trim();
  const url = webUrl(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
  return url && new URL(url).hostname.includes(".") ? url : undefined;
}

/** Only ordinary web links (http/https); anything else (javascript:, data:, …) is dropped. */
export function webUrl(u: unknown): string | undefined {
  if (typeof u !== "string") return undefined;
  try {
    const url = new URL(u.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
