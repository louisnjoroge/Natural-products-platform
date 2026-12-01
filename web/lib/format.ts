import type { Availability } from "./types";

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

/** wa.me link with a friendly first message. */
export function whatsappLink(number: string | undefined, text: string): string | undefined {
  if (!number) return undefined;
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
