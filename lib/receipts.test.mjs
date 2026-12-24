import assert from "node:assert/strict";
import test from "node:test";
import * as R from "./receipts.ts";

const market = (id) => ({ id, symbol: id, name: id, image: null, price: 1, change: null });
const item = (brand, price, confidence = 0.9, company = brand) => ({
  raw: null,
  name: `${brand} thing`,
  qty: 1,
  price,
  company,
  confidence,
  brand: brand && market(brand),
});
const receipt = (items, more = {}) => ({
  store: "Shop",
  date: "2026-12-24",
  currency: "IDR",
  total: 87500,
  usdRate: 0.00006,
  items,
  answers: {},
  ...more,
});

test("a basket holds sure items, and doubtful ones only after a yes", () => {
  const r = receipt([item("ko", 100), item("pep", 50, 0.5), item(null, 30, 0.9, "Indofood"), item("ko", 20)]);
  assert.deepEqual(
    R.groupsOf(r).map((g) => [g.brand.id, g.spent, g.items.length]),
    [["ko", 120, 2]],
  );
  assert.deepEqual([R.unsure(r, 0), R.unsure(r, 1), R.unsure(r, 2)], [false, true, false]);
  const answered = { ...r, answers: { 0: false, 1: true } };
  assert.deepEqual(
    R.groupsOf(answered).map((g) => [g.brand.id, g.spent]),
    [
      ["pep", 50],
      ["ko", 20],
    ],
  );
  assert.equal(R.unsure(answered, 1), false);
});

test("the split adds up to the cent and never makes a buy below one dollar", () => {
  const groups = R.groupsOf(receipt([item("a", 60), item("b", 40), item("c", 3), item("d", null)]));
  for (const cents of [100, 101, 199, 333, 500, 2000, 10_000]) {
    const { lines, left } = R.split(groups, cents);
    assert.equal(
      lines.reduce((sum, l) => sum + l.cents, 0),
      cents,
    );
    assert.ok(lines.every((l) => l.cents >= 100));
    assert.equal(lines.length + left.length, 4);
    assert.equal(lines[0].group.brand.id, "a");
  }
  assert.deepEqual(R.split(groups, 99).lines, []);
  assert.deepEqual(R.split([], 500), { lines: [], left: [] });
  const same = R.groupsOf(receipt(["a", "b", "c"].map((b) => item(b, 10))));
  assert.equal(R.split(same, 100).lines.length, 1, "one dollar cannot be split");
  assert.equal(R.split(same, 300).lines.length, 3);
});

test("rounding up fits the currency", () => {
  assert.equal(R.roundUp({ total: 87_500, usdRate: 0.00006 }), 15);
  assert.equal(R.roundUp({ total: 63.48, usdRate: 1 }), 52);
  assert.equal(R.roundUp({ total: 5, usdRate: 1 }), 0);
  assert.equal(R.roundUp({ total: 5, usdRate: null }), null);
});

test("a receipt is kept once, and a second scan does not lose what was bought", () => {
  const r = receipt([item("ko", 100)]);
  const id = R.receiptId(r);
  assert.equal(R.receiptId({ ...r, store: "SHOP" }), id);
  assert.notEqual(R.receiptId({ ...r, total: 1 }), id);
  assert.notEqual(R.receiptId({ ...r, date: null }), R.receiptId({ ...r, date: null }));
  let all = R.addReceipt([], r, id);
  const buy = { brand: "ko", usd: 5, state: "done" };
  const now = new Date();
  all = R.changeReceipt(all, id, (x) => ({
    ...x,
    boughtAt: +now,
    buys: [buy, { ...buy, state: "failed" }, { ...buy, state: "unknown" }],
  }));
  assert.equal(R.addReceipt(all, r, id), all);
  assert.equal(R.spentToday(all, now), 10);
  assert.equal(R.spentToday(all, new Date(+now + 2 * 864e5)), 0);
  assert.equal(
    R.spentToday(
      R.changeReceipt(all, id, (x) => ({ ...x, practice: true })),
      now,
    ),
    0,
  );
  assert.deepEqual(R.parseReceipts(JSON.stringify(all)), all);
  assert.deepEqual([R.parseReceipts("{"), R.parseReceipts('[{"a":1}]')], [[], []]);
});

test("the recap names who got the most", () => {
  const r = receipt([item("ko", 60), item(null, 90, 0.9, "Indofood"), item(null, 50, 0.9, null)]);
  assert.deepEqual(R.biggest(r), { company: "Indofood", share: 0.45 });
  assert.equal(R.biggest(receipt([])), null);
  assert.equal(R.inCurrency(87500, "IDR").replace(/\s/g, ""), "Rp87,500");
  assert.equal(R.inCurrency(63.48, "USD"), "$63.48");
  assert.equal(R.dayOf("2026-12-24"), "24 December 2026");
});
