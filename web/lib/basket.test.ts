import { test } from "node:test";
import assert from "node:assert/strict";
import { addLine, byMaker, orderMessage, setQty, totals, type BasketLine } from "./basket";

const soap: BasketLine = { productId: "p1", name: "Goat Milk Soap", priceKes: 450, qty: 1, makerSlug: "mugzies", makerName: "Mugzie's", whatsapp: "254700000001" };
const butter: BasketLine = { productId: "p2", name: "Shea Butter", size: "250g", priceKes: 1200, priceMaxKes: 2000, qty: 1, makerSlug: "mugzies", makerName: "Mugzie's", whatsapp: "254700000001" };
const oil: BasketLine = { productId: "p3", name: "Rosemary Oil", priceKes: 800, qty: 1, makerSlug: "liafro", makerName: "Liafro", whatsapp: "254700000002" };

test("plus and minus change the quantity; zero removes the item", () => {
  let b = addLine([], soap);
  b = addLine(b, { ...soap, qty: 2 });
  assert.equal(b[0].qty, 3);
  b = setQty(b, "p1", undefined, 2);
  assert.equal(b[0].qty, 2);
  b = setQty(b, "p1", undefined, 0);
  assert.equal(b.length, 0);
  assert.equal(setQty(addLine([], soap), "p1", undefined, 500)[0].qty, 99);
});

test("same product in another size is its own line", () => {
  const b = addLine(addLine([], butter), { ...butter, size: "500g" });
  assert.equal(b.length, 2);
});

test("totals add quantities and amounts; size-dependent prices make it a 'from' total", () => {
  const b = [{ ...soap, qty: 2 }, butter];
  assert.deepEqual(totals(b), { qty: 3, amount: 2100, from: true });
  assert.deepEqual(totals([{ ...soap, qty: 2 }]), { qty: 2, amount: 900, from: false });
});

test("one WhatsApp order per maker, with each item, total quantity and total amount", () => {
  const groups = byMaker([{ ...soap, qty: 2 }, oil, butter]);
  assert.deepEqual(groups.map((g) => g.makerSlug), ["mugzies", "liafro"]);
  const msg = orderMessage("Mugzie's", groups[0].lines);
  assert.match(msg, /2 × Goat Milk Soap — KES 900/);
  assert.match(msg, /1 × Shea Butter \(250g\) — from KES 1,200/);
  assert.match(msg, /Total: 3 items, from KES 2,100/);
  assert.match(msg, /confirm the final total/);
  assert.match(orderMessage("Liafro", groups[1].lines), /Total: 1 item, KES 800\n/);
});

test("a size with its own price gives an exact total in the WhatsApp order", () => {
  const line: BasketLine = { productId: "c1", name: "Clove Essential Oil", size: "30ml", priceKes: 1800, qty: 2, makerSlug: "mugzies", makerName: "Mugzie's", whatsapp: "1" };
  const msg = orderMessage("Mugzie's", [line]);
  assert.match(msg, /2 × Clove Essential Oil \(30ml\) — KES 3,600/);
  assert.match(msg, /Total: 2 items, KES 3,600/);
  assert.doesNotMatch(msg, /from|confirm the final total/);
});

test("a damaged basket on the phone is cleaned, never crashes", async () => {
  const { cleanLine, setQty: sq } = await import("./basket");
  const good = { productId: "p1", name: "Soap", priceKes: 450, qty: 2, makerSlug: "m", makerName: "M", whatsapp: "254700000000" };
  for (const bad of [null, "x", 5, {}, { ...good, qty: "2" }, { ...good, qty: -3 }, { ...good, priceKes: "450" },
    { ...good, priceKes: Infinity }, { ...good, priceKes: 1e12 }, { ...good, name: 7 }]) {
    assert.equal(cleanLine(bad), null, JSON.stringify(bad));
  }
  assert.equal(cleanLine({ ...good, qty: 5000 })!.qty, 99);
  assert.equal(cleanLine({ ...good, name: "Soap \uD83D" })!.name, "Soap �");
  assert.deepEqual(sq([cleanLine(good)!], "p1", undefined, NaN), []);
});
