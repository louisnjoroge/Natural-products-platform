// Product rules shared by the app and mirrored in the database.

/** Kenyan phone numbers to +2547XXXXXXXX / +2541XXXXXXXX form, or null if not valid. */
export function normalizeKenyanPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local: string | null = null;
  if (/^0[17]\d{8}$/.test(digits)) local = digits.slice(1);
  else if (/^254[17]\d{8}$/.test(digits)) local = digits.slice(3);
  else if (/^[17]\d{8}$/.test(digits)) local = digits;
  return local ? `+254${local}` : null;
}

/** Unique, URL-safe shop link from a business name ("Vera's Botanicals" -> "veras-botanicals"). */
export function makeSlug(name: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  let base = name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  if (!base) base = "maker";
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const CLAIM_WORDS: [RegExp, string][] = [
  [/\bcur(e|es|ed|ing)\b/i, "cure"],
  // "treat" as a medical verb, not "treat yourself / treat your lips right"
  [/\btreat(s|ed|ing)?\b(?!\s+(your|yourself|yo|you|them|her|him|someone|my|our))/i, "treat"],
  // "treatment for acne" is a claim; "moisture/hair/spa treatment" is just beauty wording
  [/(?<!(moisture|hair|spa|deep|beauty|conditioning|scalp|oil)\s)\btreatments?\s+(for|of)\b/i, "treatment for"],
  [/\bheal(s|ed|ing)?\b/i, "heal"],
  [/\bprevent(s|ed|ing)?\b/i, "prevent"],
  [/\bremed(y|ies)\s+for\b/i, "remedy for"],
  [/\b\w*(tibu|ponya)\b/i, "tibu/ponya (Swahili: treat/cure)"],
];

/**
 * Health-claim guardrail: words a listing must not use. Asili's wording is "helps with",
 * never "cures" or "treats". Returns the words found (empty = fine).
 */
export function findHealthClaims(text: string): string[] {
  return CLAIM_WORDS.filter(([re]) => re.test(text)).map(([, w]) => w);
}

/**
 * A gentler rewording to OFFER the maker (never forced): keeps their sentences that
 * don't make health claims, and adds "Helps with …" from the concerns they chose.
 */
export function suggestWording(text: string, concernNames: string[] = []): string {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const kept = sentences.filter((s) => findHealthClaims(s).length === 0);
  if (concernNames.length) {
    const list = concernNames.map((c) => c.toLowerCase());
    const last = list.pop();
    kept.push(`Helps with ${list.length ? `${list.join(", ")} and ${last}` : last}.`);
  }
  return kept.join(" ");
}

export const DEMO_CODE = "123456";
