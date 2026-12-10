"use client";
// Basket on the buyer side: choose quantities with − / +, then send one WhatsApp order per maker
// showing each item, the total quantity and the total amount. Saved on this phone only.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  addLine, BASKET_EVENT, byMaker, MAX_QTY, orderMessage, readBasket, removeMaker, setQty, totalLabel, totals, writeBasket,
  type BasketLine, type Totals,
} from "@/lib/basket";
import { kes, whatsappLink } from "@/lib/format";
import type { SizePrice } from "@/lib/types";

export function useBasket() {
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => setLines(readBasket());
    load();
    setReady(true);
    window.addEventListener(BASKET_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(BASKET_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const save = useCallback((next: BasketLine[]) => {
    setLines(next);
    writeBasket(next);
  }, []);
  return { lines, ready, save };
}

export function Stepper({ value, onChange, label, min = 1 }: { value: number; onChange: (n: number) => void; label: string; min?: number }) {
  const btn: React.CSSProperties = { width: 44, height: 44, borderRadius: 12, border: "1.5px solid var(--forest)", background: "#fff", color: "var(--forest)", fontSize: 22, fontWeight: 700, lineHeight: 1 };
  return (
    <div className="row" role="group" aria-label={label} style={{ gap: 10, alignItems: "center" }}>
      <button type="button" style={btn} aria-label="One less" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <strong aria-live="polite" style={{ minWidth: 28, textAlign: "center", fontSize: 18 }}>{value}</strong>
      <button type="button" style={btn} aria-label="One more" disabled={value >= MAX_QTY} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

/** On a product page: size, quantity, add to basket, or order just this on WhatsApp. */
export function AddToBasket(props: Omit<BasketLine, "qty" | "size"> & { sizes?: string[]; sizePrices?: SizePrice[] }) {
  const { sizes: sizeNames, sizePrices, ...product } = props;
  // With each size's own price, the chosen size sets the exact price (no "from").
  const priced = sizePrices && sizePrices.length > 0;
  const sizes = priced ? sizePrices.map((s) => s.label) : sizeNames;
  const firstInStock = priced ? (sizePrices.find((s) => s.inStock !== false) ?? sizePrices[0]).label : sizes?.[0];
  const { lines, save } = useBasket();
  const [qty, setQ] = useState(1);
  const [size, setSize] = useState<string | undefined>(firstInStock);
  const [added, setAdded] = useState(false);

  const chosen = priced ? sizePrices.find((s) => s.label === size) : undefined;
  const line: BasketLine = chosen
    ? { ...product, priceKes: chosen.priceKes, priceMaxKes: undefined, size, qty }
    : { ...product, size, qty };
  const t: Totals = totals([line]);
  const inBasket = lines.filter((l) => l.makerSlug === product.makerSlug);
  const now = whatsappLink(product.whatsapp, orderMessage(product.makerName, [line]));

  return (
    <div className="stack" style={{ gap: 12 }}>
      {sizes && sizes.length > 1 && (
        <label className="field">
          Size
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            {priced
              ? sizePrices.map((s) => (
                  <option key={s.label} value={s.label} disabled={s.inStock === false}>
                    {s.label} · {kes(s.priceKes)}{s.inStock === false ? " (sold out)" : ""}
                  </option>
                ))
              : sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
      <div className="row between" style={{ alignItems: "center" }}>
        <Stepper value={qty} onChange={(n) => { setQ(n); setAdded(false); }} label={`Quantity of ${product.name}`} />
        <strong className="small">{totalLabel(t)}</strong>
      </div>
      <button className="btn primary block" type="button" onClick={() => { save(addLine(lines, line)); setAdded(true); setQ(1); }}>
        Add to basket
      </button>
      {added && (
        <p className="small" role="status">
          Added. <Link href="/basket" style={{ color: "var(--forest)", fontWeight: 600 }}>See basket ({totalLabel(totals(readBasket()))}) →</Link>
        </p>
      )}
      {now && inBasket.length === 0 && (
        <a className="btn secondary block" href={now} rel="noopener" target="_blank">Order just this on WhatsApp</a>
      )}
    </div>
  );
}

/** Slim bar at the bottom of buyer pages while the basket has something in it. */
export function BasketBar() {
  const path = usePathname() ?? "";
  const { lines, ready } = useBasket();
  if (!ready || !lines.length || path.startsWith("/basket") || path.startsWith("/sell") || path.startsWith("/login") || path.startsWith("/auth")) return null;
  return (
    <Link
      href="/basket"
      className="row between"
      style={{
        position: "fixed", left: 12, right: 12, bottom: 12, zIndex: 50, maxWidth: 456, margin: "0 auto",
        background: "var(--forest)", color: "#fff", borderRadius: 14, padding: "12px 16px", boxShadow: "0 6px 20px rgba(0,0,0,.18)",
      }}
    >
      <strong className="small">Basket · {totalLabel(totals(lines))}</strong>
      <span className="small" aria-hidden="true">Send order →</span>
    </Link>
  );
}

/** The basket page: one section per maker, each with its own WhatsApp order. */
export function BasketView() {
  const { lines, ready, save } = useBasket();
  const [sent, setSent] = useState<string[]>([]);
  if (!ready) return <p className="muted">Loading…</p>;
  if (!lines.length) {
    return (
      <div className="stack" style={{ gap: 12 }}>
        <p className="small muted">Your basket is empty.</p>
        <Link className="btn primary block" href="/shop">Find products</Link>
      </div>
    );
  }
  const groups = byMaker(lines);
  return (
    <div className="stack" style={{ gap: 16 }}>
      {groups.length > 1 && (
        <p className="small muted">You&apos;re buying from {groups.length} makers. Each one gets their own WhatsApp order, and you pay each maker directly.</p>
      )}
      {groups.map((g) => {
        const t = totals(g.lines);
        const wa = whatsappLink(g.whatsapp, orderMessage(g.makerName, g.lines));
        return (
          <section key={g.makerSlug} className="card stack" style={{ gap: 12 }}>
            <Link href={`/m/${g.makerSlug}`} className="h2" style={{ fontSize: 18 }}>{g.makerName}</Link>
            {g.lines.map((l) => (
              <div key={`${l.productId}|${l.size ?? ""}`} className="stack" style={{ gap: 6 }}>
                <div className="row between">
                  <span className="small">{l.name}{l.size ? ` (${l.size})` : ""}</span>
                  <span className="small">{totalLabel(totals([l])).split(" · ")[1]}</span>
                </div>
                <div className="row between" style={{ alignItems: "center" }}>
                  <Stepper value={l.qty} min={0} onChange={(n) => save(setQty(lines, l.productId, l.size, n))} label={`Quantity of ${l.name}`} />
                  <span className="tiny">{kes(l.priceKes)}{l.priceMaxKes && l.priceMaxKes > l.priceKes ? "+" : ""} each</span>
                </div>
              </div>
            ))}
            <div className="row between" style={{ borderTop: "1px solid #e6e4dc", paddingTop: 10 }}>
              <strong>Total</strong>
              <strong>{totalLabel(t)}</strong>
            </div>
            {t.from && <p className="tiny">Some prices depend on size: the maker confirms the final total.</p>}
            {wa && (
              <a className="btn primary block" href={wa} rel="noopener" target="_blank" onClick={() => setSent((s) => [...s, g.makerSlug])}>
                Send order to {g.makerName} on WhatsApp
              </a>
            )}
            {sent.includes(g.makerSlug) && (
              <button type="button" className="btn secondary block" onClick={() => save(removeMaker(lines, g.makerSlug))}>
                Order sent: clear these items
              </button>
            )}
          </section>
        );
      })}
      <p className="tiny">Asili doesn&apos;t take orders or hold money: you agree pickup or delivery and pay each maker directly.</p>
    </div>
  );
}
