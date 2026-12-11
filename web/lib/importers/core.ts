// Turns products read from a maker's own website into Asili products.
// Nothing here changes the maker's website; the maker reviews everything before it goes live.
import { CATEGORIES, CONCERNS } from "../sample-data";
import { detectConcerns } from "../search";
import { findHealthClaims, suggestWording } from "../rules";
import { MAX_PRICE_KES } from "../price";
import { cleanText, clip, webUrl } from "../text";
import type { SizePrice } from "../types";

export interface ImportedProduct {
  externalId: string;
  name: string;
  priceKes: number;
  priceMaxKes?: number;
  sizes: string[];
  /** Each size's own price, when the website gives it. */
  sizePrices?: SizePrice[];
  inStock: boolean;
  siteCategories: string[];
  description: string;
  ingredients?: string;
  url?: string;
  imageUrl?: string;
}

export interface ImportReviewItem extends ImportedProduct {
  /** Suggested Asili category slug (maker can change it). */
  category: string;
  /** Suggested "helps with" concern slugs (maker can change them). */
  concerns: string[];
  /** Words like cure/treat found in the description (shown as a gentle tip, never blocking). */
  claims: string[];
  /** Optional gentler wording the maker can choose to use. */
  suggestedDescription?: string;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" };

/** Plain text from HTML: block tags become line breaks, tags removed, entities decoded. */
export function stripHtml(html: string): string {
  return (typeof html === "string" ? html : "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        // Only real, visible characters; a broken code (e.g. &#99999999;) is dropped, not fatal.
        return Number.isFinite(code) && code >= 0x20 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) && code !== 0x7f
          ? String.fromCodePoint(code) : "";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** "Ingredients: shea butter, cocoa butter." -> "shea butter, cocoa butter" */
export function extractIngredients(text: string): string | undefined {
  const m = text.match(/ingredients?\s*[:\-–]\s*([^\n]+)/i);
  if (!m) return undefined;
  return m[1].replace(/\.\s*$/, "").trim().slice(0, 400) || undefined;
}

const CATEGORY_RULES: [RegExp, string][] = [
  [/soap deck|soap dish|soap holder|dispenser/i, "accessories"],
  [/hamper|gift|bundle|\bset\b/i, "gift-sets"],
  [/candle|diffuser|wax melt|incense|room spray/i, "candles"],
  [/foot soak|\bsoak\b|scrub/i, "bath"],
  [/essential oil/i, "essential-oils"],
  [/lip/i, "lips"],
  [/beard/i, "beard"],
  [/soap|bath|salt|deodorant/i, "bath"],
  [/face|facial|mask|toner|rose water|serum/i, "face"],
  [/hair|scalp|edges|curl|afro/i, "hair-care"],
  [/butter|cream|lotion|balm/i, "butters-creams"],
  [/oil/i, "oils"],
  [/tea|infusion/i, "herbal-teas"],
  [/snack|honey|granola|\bnuts?\b|peanut/i, "snacks"],
];

/** Best Asili category from the site's categories and the product name. */
export function suggestCategory(name: string, siteCategories: string[]): string {
  // Product name first (more specific), then the site's own categories.
  for (const text of [name, siteCategories.join(" ")]) {
    for (const [re, slug] of CATEGORY_RULES) if (re.test(text)) return slug;
  }
  return CATEGORIES[0].slug;
}

const okPrice = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_PRICE_KES;

/**
 * Last check on everything a website gave us, so one odd product (broken characters, a silly price,
 * a non-web link) is cleaned or skipped instead of stopping the whole shop from syncing.
 */
export function cleanImported(p: ImportedProduct): ImportedProduct | null {
  const name = clip(cleanText(p.name).trim(), 200);
  if (!name || !okPrice(p.priceKes)) return null;
  const sizePrices = (p.sizePrices ?? [])
    .map((s) => ({ label: clip(cleanText(s?.label).trim(), 40), priceKes: s?.priceKes, inStock: s?.inStock !== false }))
    .filter((s) => s.label && okPrice(s.priceKes)) as SizePrice[];
  return {
    externalId: clip(cleanText(p.externalId), 100),
    name,
    priceKes: Math.round(p.priceKes),
    priceMaxKes: okPrice(p.priceMaxKes) && p.priceMaxKes! > p.priceKes ? Math.round(p.priceMaxKes!) : undefined,
    sizes: (Array.isArray(p.sizes) ? p.sizes : []).map((s) => clip(cleanText(s).trim(), 40)).filter(Boolean).slice(0, 30),
    sizePrices: sizePrices.length ? sizePrices.slice(0, 30) : undefined,
    inStock: p.inStock !== false,
    siteCategories: (Array.isArray(p.siteCategories) ? p.siteCategories : []).map((c) => clip(cleanText(c), 100)).filter(Boolean),
    description: clip(cleanText(p.description), 2000),
    ingredients: p.ingredients ? clip(cleanText(p.ingredients), 400) || undefined : undefined,
    url: webUrl(p.url),
    imageUrl: webUrl(p.imageUrl),
  };
}

/** Turn imported products into review items with suggestions. */
export function toReviewItems(products: ImportedProduct[]): ImportReviewItem[] {
  return products.map(cleanImported).filter((p): p is ImportedProduct => p !== null).map((p) => {
    const concerns = detectConcerns(`${p.name}. ${p.description}`, CONCERNS).map((c) => c.slug);
    const claims = findHealthClaims(p.description);
    const names = CONCERNS.filter((c) => concerns.includes(c.slug)).map((c) => c.name);
    return {
      ...p,
      category: suggestCategory(p.name, p.siteCategories),
      concerns,
      claims,
      suggestedDescription: claims.length ? suggestWording(p.description, names) : undefined,
    };
  });
}

/**
 * Short description for Asili: the opening lines of the site's description, up to ~500
 * characters, without dangling headings like "What's inside:" or "How to use:".
 */
export function shorten(text: string, max = 500): string {
  const lines: string[] = [];
  let len = 0;
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    if (/^ingredients?\s*[:\-–]/i.test(line)) continue; // kept separately
    if (len + line.length > max && lines.length) break;
    lines.push(line);
    len += line.length + 1;
  }
  while (lines.length && /:\s*$/.test(lines[lines.length - 1])) lines.pop();
  const t = lines.join(" ");
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, "")}…` : t;
}

/** "hair butter |protein free" -> "Hair Butter · Protein Free" (only when the site used all lower case). */
export function tidyName(name: string): string {
  let n = name.replace(/\s*\|\s*/g, " · ").replace(/\s+/g, " ").trim();
  if (n === n.toLowerCase()) n = n.replace(/(^|[\s(\-–·&])([a-z])/g, (_m, pre: string, c: string) => pre + c.toUpperCase());
  return n;
}
