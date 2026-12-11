// "Download my products": a spreadsheet file (CSV) a maker can open in any spreadsheet app.
import type { DemoProduct } from "./demo-store";
import { sizeChoices } from "./pricing";

const COLUMNS = ["Name", "Category", "Price (KES)", "Sizes and prices", "Availability", "Helps with", "Description", "Ingredients", "Free from", "Link on my website"];

/** One cell: quoted, with formulas defused (a cell starting with = + - @ is shown as text). */
function cell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function productsCsv(products: DemoProduct[]): string {
  const rows = products.map((p) => [
    p.name, p.category, p.priceKes,
    sizeChoices(p).map((c) => `${c.label}${c.priceKes !== undefined ? ` ${c.priceKes}` : ""}${c.inStock ? "" : " (sold out)"}`).join("; "),
    p.availability, p.concerns.join("; "), p.description, p.ingredients, p.freeFrom.join("; "), p.sourceUrl ?? "",
  ]);
  // The first character tells spreadsheet apps the file is UTF-8 (names with é, emoji, Swahili).
  return "﻿" + [COLUMNS, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
