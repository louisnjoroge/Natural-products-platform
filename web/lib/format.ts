import { cleanText } from "./text";
import type { Availability, Product } from "./types";

export const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;
/** "KES 1,500" or "from KES 1,500" when sizes have different prices. */
export const priceLabel = (p: { priceKes: number; priceMaxKes?: number }) =>
  p.priceMaxKes && p.priceMaxKes > p.priceKes ? `from ${kes(p.priceKes)}` : kes(p.priceKes);
export const km = (d: number) => `${d < 10 ? d.toFixed(1) : Math.round(d)} km`;

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: "Available",
  low: "Low stock",
  out: "Sold out",
  ask: "Ask maker",
};

/** " · Sample maker" / " · Test listing" after a maker's name, so test data is never mistaken for real. */
export function originSuffix(m: { dataOrigin?: string; testListing?: boolean }): string {
  if (m.dataOrigin === "sample") return " · Sample maker";
  if (m.testListing || m.dataOrigin === "test") return " · Test listing";
  return "";
}

/** wa.me link with a friendly first message. */
export function whatsappLink(number: string | undefined, text: string): string | undefined {
  if (!number) return undefined;
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(cleanText(text))}`;
}

/** Contrast between two #rrggbb colours (WCAG). */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A maker's brand colour, darkened just enough for white text on it to be easy to read (4.5:1). */
export function readableOnWhite(color: string | undefined, fallback = "#1e5b3f"): string {
  if (!color || !/^#[0-9a-fA-F]{6}$/.test(color)) return fallback;
  let c = color.toLowerCase();
  for (let i = 0; i < 20 && contrast("#ffffff", c) < 4.5; i++) {
    c = "#" + [1, 3, 5].map((k) => Math.round(parseInt(c.slice(k, k + 2), 16) * 0.92).toString(16).padStart(2, "0")).join("");
  }
  return c;
}

/** Photo address for a list (small copy) or the product page (large copy); the maker's original until a copy exists. */
export function photoUrl(p: Pick<Product, "imageUrl" | "photoSmall" | "photoLarge">, size: "small" | "large"): string | undefined {
  return (size === "small" ? p.photoSmall : p.photoLarge) ?? p.imageUrl;
}
