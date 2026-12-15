import { test } from "node:test";
import assert from "node:assert/strict";
import { fillDays, makersMissingPhotos, nairobiDate, newMakersPerWeek, shelfSummary, type ReportMaker, type ReportProduct } from "./reports";

const soaps = { slug: "soaps", name: "Soaps", shown: true };
const candles = { slug: "candles", name: "Candles", shown: false };
const makers: ReportMaker[] = [
  { id: "a", business_name: "A", slug: "a", status: "active", created_at: "2026-12-14T21:30:00Z" }, // Tue 15 Dec in Nairobi
  { id: "b", business_name: "B", slug: "b", status: "suspended", created_at: "2026-12-07T08:00:00Z" },
];
const p = (maker_id: string, is_published: boolean, hidden_reason: string | null, categories = soaps, image_url: string | null = "x.jpg"): ReportProduct =>
  ({ maker_id, is_published, hidden_reason, image_url, categories });

test("shelf summary: buyers see only published products of live makers on shown shelves", () => {
  const rows = shelfSummary([
    p("a", true, null), p("a", false, "admin_hidden"), p("a", false, "awaiting_approval"),
    p("b", true, null),                       // locked maker: listed, not seen
    p("a", true, null, candles),              // hidden shelf: listed, not seen
  ], makers);
  const s = rows.find((r) => r.slug === "soaps")!;
  assert.equal(s.listed, 4);
  assert.equal(s.seenByBuyers, 1);
  assert.deepEqual(s.hidden, { awaiting_approval: 1, maker_hidden: 0, not_on_site: 0, admin_hidden: 1 });
  assert.equal(rows.find((r) => r.slug === "candles")!.seenByBuyers, 0);
  assert.equal(rows[0].slug, "soaps", "shown shelves first");
});

test("makers missing photos: live makers with more than half their published products unpictured", () => {
  const out = makersMissingPhotos([
    p("a", true, null, soaps, null), p("a", true, null, soaps, null), p("a", true, null),
    p("b", true, null, soaps, null), // locked maker: not listed
  ], makers);
  assert.deepEqual(out.map((o) => [o.maker.id, o.withoutPhoto, o.published]), [["a", 2, 3]]);
});

test("dates follow Nairobi time and weeks start on Monday", () => {
  assert.equal(nairobiDate(new Date("2026-12-14T21:30:00Z")), "2026-12-15");
  const weeks = newMakersPerWeek(makers, 2, new Date("2026-12-15T09:00:00Z"));
  assert.deepEqual(weeks, [{ week: "2026-12-07", makers: 1 }, { week: "2026-12-14", makers: 1 }]);
});

test("every day in the period gets a row, zero where nothing was counted", () => {
  const days = fillDays([{ day: "2026-12-14", n: 3 }], 3, (day) => ({ day, n: 0 }), new Date("2026-12-15T09:00:00Z"));
  assert.deepEqual(days, [{ day: "2026-12-13", n: 0 }, { day: "2026-12-14", n: 3 }, { day: "2026-12-15", n: 0 }]);
});
