// The buyer's basket: kept on this phone only. Asili never takes the order or the money: the basket
// just builds one clear WhatsApp message per maker (items, quantities, total) for the buyer to send.
import { kes } from "./format";

export interface BasketLine {
  productId: string;
  name: string;
  size?: string;
  priceKes: number;
  /** Set when the price depends on the size ("from KES X"). */
  priceMaxKes?: number;
  qty: number;
  makerSlug: string;
  makerName: string;
  whatsapp: string;
}

export const MAX_QTY = 99;
const key = (l: Pick<BasketLine, "productId" | "size">) => `${l.productId}|${l.size ?? ""}`;
const clampQty = (n: number) => Math.max(0, Math.min(MAX_QTY, Math.floor(n)));

/** Adds qty of a product (same product + size adds up). */
export function addLine(lines: BasketLine[], line: BasketLine): BasketLine[] {
  const k = key(line);
  const found = lines.find((l) => key(l) === k);
  if (!found) return line.qty > 0 ? [...lines, { ...line, qty: clampQty(line.qty) }] : lines;
  return lines.map((l) => (key(l) === k ? { ...l, ...line, qty: clampQty(l.qty + line.qty) } : l));
}

/** Sets a line's quantity; 0 removes it. */
export function setQty(lines: BasketLine[], productId: string, size: string | undefined, qty: number): BasketLine[] {
  const k = key({ productId, size });
  const q = clampQty(qty);
  return q === 0 ? lines.filter((l) => key(l) !== k) : lines.map((l) => (key(l) === k ? { ...l, qty: q } : l));
}

export function removeMaker(lines: BasketLine[], makerSlug: string): BasketLine[] {
  return lines.filter((l) => l.makerSlug !== makerSlug);
}

export interface Totals {
  qty: number;
  amount: number;
  /** True when some prices depend on size, so the total is a starting price. */
  from: boolean;
}

export function totals(lines: BasketLine[]): Totals {
  return {
    qty: lines.reduce((n, l) => n + l.qty, 0),
    amount: lines.reduce((n, l) => n + l.qty * l.priceKes, 0),
    from: lines.some((l) => l.priceMaxKes != null && l.priceMaxKes > l.priceKes),
  };
}

/** One group per maker, in the order they were first added. */
export function byMaker(lines: BasketLine[]): { makerSlug: string; makerName: string; whatsapp: string; lines: BasketLine[] }[] {
  const groups = new Map<string, { makerSlug: string; makerName: string; whatsapp: string; lines: BasketLine[] }>();
  for (const l of lines) {
    const g = groups.get(l.makerSlug) ?? { makerSlug: l.makerSlug, makerName: l.makerName, whatsapp: l.whatsapp, lines: [] };
    g.lines.push(l);
    groups.set(l.makerSlug, g);
  }
  return [...groups.values()];
}

const money = (t: Totals) => `${t.from ? "from " : ""}${kes(t.amount)}`;
export const itemsLabel = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
export const totalLabel = (t: Totals) => `${itemsLabel(t.qty)} · ${money(t)}`;

/** The WhatsApp message to one maker: each item, quantity and line total, then the total. */
export function orderMessage(makerName: string, lines: BasketLine[]): string {
  const rows = lines.map((l) => {
    const name = l.size ? `${l.name} (${l.size})` : l.name;
    const sub: Totals = { qty: l.qty, amount: l.qty * l.priceKes, from: l.priceMaxKes != null && l.priceMaxKes > l.priceKes };
    return `• ${l.qty} × ${name} — ${money(sub)}`;
  });
  const t = totals(lines);
  return [
    `Hi ${makerName}, I'd like to order these (found on Asili):`,
    ...rows,
    `Total: ${itemsLabel(t.qty)}, ${money(t)}`,
    ...(t.from ? ["Some prices depend on size, so please confirm the final total."] : []),
    "Please confirm availability, and pickup or delivery.",
  ].join("\n");
}

// ---------------------------------------------------------------------------------------------
// Saved on this phone

const STORE = "asili.basket";
export const BASKET_EVENT = "asili-basket";

export function readBasket(): BasketLine[] {
  try {
    const raw = window.localStorage.getItem(STORE);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function writeBasket(lines: BasketLine[]) {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(lines));
  } catch {
    /* storage blocked: the basket lasts until the page closes */
  }
  window.dispatchEvent(new Event(BASKET_EVENT));
}
