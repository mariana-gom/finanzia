import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../src/lib/ledger.ts";
const accounts = [
  ["a", 1],
  ["b", 2],
  ["c", 1],
].map(([id, person]) => ({
  id,
  person,
  opening: 1000000,
  opened: "2026-01-01",
}));
const spend = (account_id, amount) => ({
  account_id,
  amount,
  kind: "expense",
  shared: true,
  day: "2026-01-20",
});
const expenses = [
  spend("a", 600000),
  spend("b", 1500000),
  spend("a", 300000),
  spend("b", 100000),
];
test("reparto al 50 %, arrastre al próximo mes y compensación", () => {
  const january = summarize(accounts, expenses, "2026-01", 3);
  assert.equal(january.owed, -350000);
  assert.equal(january.expenses, 2500000);
  assert.deepEqual(january.paid, [0, 900000, 1600000]);
  const feb = summarize(accounts, expenses, "2026-02", 0);
  assert.equal(feb.owed, -350000);
  assert.equal(feb.total, 500000);
  assert.equal(feb.expenses, 0);
  const paid = summarize(
    accounts,
    [
      ...expenses,
      {
        kind: "settlement",
        account_id: "a",
        destination: "b",
        amount: 350000,
        day: "2026-02-02",
      },
    ],
    "2026-02",
    0,
  );
  assert.equal(paid.owed, 0);
  assert.equal(paid.total, 500000);
  assert.equal(paid.expenses + paid.income, 0);
});
test("transferencia propia, gastos personales y pesos impares", () => {
  const ledger = summarize(
    accounts,
    [
      {
        kind: "transfer",
        account_id: "a",
        destination: "c",
        amount: 200000,
        day: "2026-01-04",
      },
      spend("a", 101),
      { ...spend("b", 70), shared: false },
    ],
    "2026-01",
    0,
  );
  assert.equal(ledger.balances.get("a"), 799899);
  assert.equal(ledger.balances.get("c"), 1200000);
  assert.equal(ledger.owed, 50);
  assert.equal(ledger.expenses, 171);
  assert.equal(ledger.income, 0);
  assert.equal(ledger.total, 2999829);
});
