// Reading a price a maker typed. Makers write prices many ways: "850", "1,000", "Ksh. 850",
// "KES 1 000", "850/=". Anything we can't read for sure gets a plain message instead of a guess
// (so "Ksh. 850" never saves as 0.85, and "350-500" never saves as 350500).

export const MAX_PRICE_KES = 1_000_000;

export type PriceResult = { ok: true; kes: number } | { ok: false; error: string };

export function parseKes(input: string, what = "the price"): PriceResult {
  let s = input.normalize("NFKC").trim();
  if (!s) return { ok: false, error: `Add ${what} in KES.` };
  s = s.replace(/^(k\s*sh?s?|kes|shs?)\.?\s*/i, ""); // Ksh, Ksh., KES, Sh, Shs
  s = s.replace(/\s*(\/=|\/-|ksh?s?\.?|kes|shs?\.?|bob)$/i, ""); // 850/=, 850 KES
  if (/^-/.test(s)) return { ok: false, error: `${cap(what)} can't be below zero.` };
  if (/\d\s*(-|–|to)\s*\d/i.test(s)) {
    return { ok: false, error: `Use one price. If it changes with size, switch on "Different sizes".` };
  }
  s = s.replace(/(\d)[,\s](?=\d{3}(\D|$))/g, "$1"); // 1,000 / 1 000
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, error: `Write ${what} as a number, e.g. 850.` };
  const kes = Number(s);
  if (kes < 1) return { ok: false, error: `${cap(what)} must be at least KES 1.` };
  if (kes > MAX_PRICE_KES) return { ok: false, error: `That price looks too high. Check ${what} (in KES).` };
  return { ok: true, kes: Math.round(kes) };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
