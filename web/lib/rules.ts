// Product rules shared by the app and mirrored in the database.

/** Kenyan phone numbers to +2547XXXXXXXX / +2541XXXXXXXX form, or null if not valid. */
export function normalizeKenyanPhone(input: string): string | null {
  const t = input.trim();
  // Only digits and the usual separators: a typo like "07l2…" or extra words is refused, not guessed.
  if (!/^\+?[\d\s().-]+$/.test(t)) return null;
  let digits = t.replace(/\D/g, "");
  if (t.startsWith("+") || digits.startsWith("00")) {
    digits = digits.replace(/^00/, "");
    if (!digits.startsWith("254")) return null; // another country's number
    digits = digits.slice(3).replace(/^0/, ""); // "+254 0712…" is common
  } else if (digits.startsWith("254") && digits.length === 12) {
    digits = digits.slice(3);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  // Kenyan mobile numbers: 7xx xxx xxx, 10x/11x xxx xxx.
  return /^(7\d{8}|1[01]\d{7})$/.test(digits) ? `+254${digits}` : null;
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

// Words for health problems: "treats" near one of these is a medical claim.
const CONDITIONS = "eczema|acne|psoriasis|dandruff|infections?|fung(us|al)|ringworm|rash(es)?|wounds?|burns?|scars?|pimples?|"
  + "boils?|warts?|pain|arthritis|hair\\s*loss|alopecia|dermatitis|diseases?|stretch\\s*marks?|chunusi|upele|vipele|mba";
const NEAR_CONDITION = new RegExp(`\\btreat(s|ed|ing|ment)?\\b(\\W+\\w+){0,3}?\\W+(${CONDITIONS})\\b`, "i");

/** Each rule: does the text make this claim? Written without look-behind so it runs on older phones. */
const CLAIM_RULES: [(t: string) => boolean, string][] = [
  // "cure(s)", "curing", and "cured my/your/of …"; not soap-making ("cured for 6 weeks", "curing time").
  [(t) => /\bcures?\b(?!\s+(time|period))/i.test(t)
    || /\bcuring\b(?!\s+(time|period|for\s+\d|process))/i.test(t)
    || /\bcured\s+(of|my|your|her|his|their|me|it|eczema|acne|psoriasis)\b/i.test(t)
    || /\b(has|have|it|this|that|which)\s+cured\b/i.test(t), "cure"],
  // "treats your eczema", "treatment for acne", "treated my rash": treat near a health problem.
  [(t) => NEAR_CONDITION.test(t)
    // ...or "treats/treating" as a verb on anything ("treats dry skin"), but not "sweet treats" / "treat yourself".
    || /\btreat(s|ing)\s+(?!yourself|yo\b|you\b|them\b|her\b|him\b|someone|your\s+(lips|skin|hair|body|feet|self)\s+(right|well|to)\b)\w+/i.test(t.replace(/\b(sweet|little|special|tasty|lovely|perfect|a|the|little)\s+treats?\b/gi, "")), "treat"],
  [(t) => /\btreatments?\s+(for|of)\b/i.test(t.replace(/\b(moisture|hair|spa|deep|beauty|conditioning|scalp|oil)\s+treatments?\b/gi, "")), "treatment for"],
  [(t) => /\bheal(s|ed|ing)?\b/i.test(t), "heal"],
  [(t) => /\bprevent(s|ed|ing)?\b/i.test(t), "prevent"],
  [(t) => /\bremed(y|ies)\s+for\b/i.test(t), "remedy for"],
  // Swahili: -tibu / matibabu (treat), ponya / ponyesha (cure), tiba (cure), "dawa ya …" (medicine for …).
  [(t) => /(tibu|tibabu|tibiwa|ponya|ponye|\btiba\b|\bdawa\s+ya\b)/i.test(t), "tibu/ponya/dawa (Swahili: treat/cure/medicine)"],
];

/**
 * Health-claim guardrail: words a listing shouldn't use. Asili's wording is "helps with",
 * never "cures" or "treats". Returns the words found (empty = fine). Only ever a gentle tip.
 */
export function findHealthClaims(text: string): string[] {
  return CLAIM_RULES.filter(([has]) => has(text)).map(([, w]) => w);
}

/** Sentences and lines, each keeping its own full stop. */
function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?\n]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/**
 * A gentler rewording to OFFER the maker (never forced): keeps their sentences and lines that
 * don't make health claims, and adds "Helps with …" from the concerns they chose.
 */
export function suggestWording(text: string, concernNames: string[] = []): string {
  const kept = sentencesOf(text).filter((s) => findHealthClaims(s).length === 0)
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`));
  if (concernNames.length) {
    const list = concernNames.map((c) => c.toLowerCase());
    const last = list.pop();
    kept.push(`Helps with ${list.length ? `${list.join(", ")} and ${last}` : last}.`);
  }
  return kept.join(" ");
}

export const DEMO_CODE = "123456";
