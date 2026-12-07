import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/data/seed";
import type { FarmDB } from "@/lib/data/types";
import { DEFAULT_ACCOUNTS, ACC } from "./chartOfAccounts";
import { createEntry, reverseEntry, toKobo, validateEntry, movements, debitBalance } from "./ledger";
import { syncLedger, depreciationSchedule } from "./sync";
import { cashFlows, changesInEquity, financialPosition, periodPresets, previousPeriod, profitOrLoss, trialBalance } from "./reports";
import { fairValueEntry, valuationLines, biologicalCounts, bioCarrying } from "./valuation";
import type { FixedAsset } from "./types";

const NOW = new Date("2026-12-07T10:00:00");
const TODAY = "2026-12-07";
const settings = { lockedThrough: null };

function seed(): FarmDB {
  return createSeed(NOW);
}

describe("ledger core", () => {
  it("converts naira to kobo without float drift", () => {
    expect(toKobo(0.1 + 0.2)).toBe(30);
    expect(toKobo(12_500.005)).toBe(1_250_001);
  });

  it("rejects unbalanced, empty and locked entries", () => {
    const unbalanced = validateEntry(
      {
        date: TODAY,
        memo: "x",
        source: "MANUAL",
        lines: [
          { account: ACC.BANK, debit: 100, credit: 0 },
          { account: ACC.CASH, debit: 0, credit: 90 },
        ],
      },
      DEFAULT_ACCOUNTS,
      settings
    );
    expect(unbalanced.join(" ")).toMatch(/must be equal/);

    const locked = validateEntry(
      {
        date: "2026-01-31",
        memo: "x",
        source: "MANUAL",
        lines: [
          { account: ACC.BANK, debit: 100, credit: 0 },
          { account: ACC.CASH, debit: 0, credit: 100 },
        ],
      },
      DEFAULT_ACCOUNTS,
      { lockedThrough: "2026-06-30" }
    );
    expect(locked.join(" ")).toMatch(/locked/);
  });

  it("reverses entries instead of editing them, and refuses double reversal", () => {
    const e = createEntry(
      [],
      {
        date: TODAY,
        memo: "Cash to bank",
        source: "MANUAL",
        lines: [
          { account: ACC.BANK, debit: 5000, credit: 0 },
          { account: ACC.CASH, debit: 0, credit: 5000 },
        ],
      },
      DEFAULT_ACCOUNTS,
      settings,
      "tester"
    );
    const { journals, reversal } = reverseEntry([e], e, DEFAULT_ACCOUNTS, settings, "tester", "error");
    expect(journals).toHaveLength(2);
    expect(reversal.lines[0]).toMatchObject({ account: ACC.BANK, debit: 0, credit: 5000 });
    expect(debitBalance(movements(journals).get(ACC.BANK))).toBe(0);
    expect(() => reverseEntry(journals, journals[0]!, DEFAULT_ACCOUNTS, settings, "t", "again")).toThrow(/already/);
  });

  it("numbers journals sequentially per year", () => {
    const draft = {
      date: TODAY,
      memo: "a",
      source: "MANUAL" as const,
      lines: [
        { account: ACC.BANK, debit: 1, credit: 0 },
        { account: ACC.CASH, debit: 0, credit: 1 },
      ],
    };
    const a = createEntry([], draft, DEFAULT_ACCOUNTS, settings, "t");
    const b = createEntry([a], draft, DEFAULT_ACCOUNTS, settings, "t");
    expect(a.number).toBe("JV-2026-000001");
    expect(b.number).toBe("JV-2026-000002");
  });
});

describe("comparative periods (IAS 1.38)", () => {
  it("compares a month with the previous month and year-to-date with the same dates last year", () => {
    expect(previousPeriod({ from: "2026-11-01", to: "2026-11-30", label: "" })).toMatchObject({ from: "2026-10-01", to: "2026-10-31" });
    expect(previousPeriod({ from: "2026-01-01", to: "2026-12-07", label: "" })).toMatchObject({ from: "2025-01-01", to: "2025-12-07" });
  });
});

describe("depreciation (IAS 16)", () => {
  const asset: FixedAsset = {
    id: "a",
    name: "Tractor",
    assetAccount: ACC.EQUIPMENT,
    accumDepAccount: ACC.ACCDEP_EQUIPMENT,
    acquisitionDate: "2026-01-15",
    cost: 1_000_00,
    residualValue: 100_00,
    usefulLifeMonths: 7,
    method: "STRAIGHT_LINE",
  };
  it("never depreciates below residual value and absorbs rounding in the last month", () => {
    const rows = depreciationSchedule(asset, "2030-01");
    expect(rows).toHaveLength(7);
    expect(rows[0]!.month).toBe("2026-02");
    expect(rows.reduce((t, r) => t + r.amount, 0)).toBe(900_00);
  });
});

describe("seeded ledger and IFRS statements", () => {
  const db = seed();
  const { accounts, journals } = db.ledger;

  it("trial balance balances", () => {
    const tb = trialBalance(accounts, journals, TODAY);
    expect(tb.balanced).toBe(true);
    expect(tb.debit).toBeGreaterThan(0);
  });

  it("statement of financial position balances", () => {
    const fp = financialPosition(accounts, journals, TODAY);
    expect(fp.totalAssets).toBe(fp.totalEquityAndLiabilities);
    expect(fp.balanced).toBe(true);
  });

  it("inventory ledger agrees with the stock register after sync", () => {
    const m = movements(journals, { to: TODAY });
    const glFeed = debitBalance(m.get(ACC.INV_FEED));
    const stockFeed = db.inventory.filter((i) => i.category === "FEED").reduce((t, i) => t + toKobo(i.currentStock * i.unitCost), 0);
    expect(glFeed).toBe(stockFeed);
  });

  it("cash-flow statement reconciles opening to closing cash", () => {
    const p = periodPresets(TODAY, 1).ytd;
    const cf = cashFlows(accounts, journals, p);
    expect(cf.reconciles).toBe(true);
    expect(cf.operating).not.toBe(0);
  });

  it("treats opening balances as the opening position, not as cash flows", () => {
    const p = periodPresets(TODAY, 1).ytd; // starts before the opening-balance journal
    const cf = cashFlows(accounts, journals, p);
    const openingCash = journals
      .find((j) => j.source === "OPENING")!
      .lines.filter((l) => ["1710", "1720", "1730"].includes(l.account))
      .reduce((t, l) => t + l.debit - l.credit, 0);
    expect(cf.opening).toBe(openingCash);
    expect(cf.groups.equity).toBe(0);
  });

  it("changes in equity ties to the statement of financial position", () => {
    const p = periodPresets(TODAY, 1).ytd;
    const ce = changesInEquity(accounts, journals, p);
    const fp = financialPosition(accounts, journals, p.to);
    expect(ce.closing.total).toBe(fp.totalEquity);
    expect(ce.opening.total + ce.profit.total + ce.sharesIssued.total + ce.dividends.total + ce.otherMovements.total).toBe(ce.closing.total);
  });

  it("profit equals revenue less expenses including the IAS 41 fair-value line", () => {
    const pl = profitOrLoss(accounts, journals, periodPresets(TODAY, 1).ytd);
    expect(pl.revenue.total).toBeGreaterThan(0);
    expect(pl.profit).toBe(
      pl.revenue.total -
        pl.costOfSales.total +
        pl.fairValue.total +
        pl.otherIncome.total -
        pl.operatingExpenses.total -
        pl.impairment.total -
        pl.financeCosts.total -
        pl.incomeTax.total
    );
  });
});

describe("automatic posting (sync)", () => {
  it("is idempotent", () => {
    const db = seed();
    const again = syncLedger(db, "t", NOW);
    expect(again.posted).toBe(0);
    expect(again.reversed).toBe(0);
  });

  it("reverses and re-posts when a sale changes, and reverses when it is deleted", () => {
    const db = seed();
    const sale = db.sales.find((s) => s.status === "PENDING")!;
    const changed: FarmDB = { ...db, sales: db.sales.map((s) => (s.id === sale.id ? { ...s, totalAmount: s.totalAmount + 1000 } : s)) };
    const r1 = syncLedger(changed, "t", NOW);
    expect(r1.reversed).toBe(1);
    expect(r1.posted).toBe(1);

    const deleted: FarmDB = { ...changed, ledger: r1.ledger, sales: changed.sales.filter((s) => s.id !== sale.id) };
    const r2 = syncLedger(deleted, "t", NOW);
    expect(r2.reversed).toBe(1);
    const live = r2.ledger.journals.filter((j) => j.sourceKey === `sale:${sale.id}` && !j.reversedBy && !j.reversalOf);
    expect(live).toHaveLength(0);
    expect(trialBalance(r2.ledger.accounts, r2.ledger.journals, TODAY).balanced).toBe(true);
  });

  it("records payment before delivery as a contract liability, then moves it to receivables on delivery (IFRS 15)", () => {
    const db = seed();
    const o = db.orders.find((x) => x.orderStatus !== "DELIVERED" && x.orderStatus !== "CANCELLED")!;
    const paid: FarmDB = { ...db, orders: db.orders.map((x) => (x.id === o.id ? { ...x, paymentStatus: "CONFIRMED" as const } : x)) };
    const r1 = syncLedger(paid, "t", NOW).ledger;
    const receipt = r1.journals.find((j) => j.sourceKey === `order:${o.id}:receipt` && !j.reversedBy)!;
    expect(receipt.lines.some((l) => l.account === ACC.CONTRACT_LIAB && l.credit > 0)).toBe(true);

    const delivered: FarmDB = {
      ...paid,
      ledger: r1,
      orders: paid.orders.map((x) => (x.id === o.id ? { ...x, orderStatus: "DELIVERED" as const, deliveryDate: NOW } : x)),
    };
    const r2 = syncLedger(delivered, "t", NOW).ledger;
    const m = movements(r2.journals.filter((j) => j.sourceKey?.startsWith(`order:${o.id}`)));
    expect(debitBalance(m.get(ACC.CONTRACT_LIAB))).toBe(0);
    expect(debitBalance(m.get(ACC.AR))).toBe(0);
  });

  it("posts prior-period changes into the first open period when the books are locked", () => {
    const db = seed();
    const locked: FarmDB = { ...db, ledger: { ...db.ledger, accountingSettings: { ...db.ledger.accountingSettings, lockedThrough: "2026-11-30" } } };
    const old = locked.sales.find((s) => s.date < new Date("2026-11-01"))!;
    const changed: FarmDB = { ...locked, sales: locked.sales.map((s) => (s.id === old.id ? { ...s, totalAmount: s.totalAmount + 500 } : s)) };
    const r = syncLedger(changed, "t", NOW).ledger;
    const fresh = r.journals.slice(db.ledger.journals.length);
    expect(fresh.length).toBeGreaterThan(0);
    expect(fresh.every((j) => j.date >= "2026-12-01")).toBe(true);
  });
});

describe("biological assets (IAS 41)", () => {
  it("remeasures to fair value less costs to sell and books the difference to profit or loss", () => {
    const base = seed();
    // Market prices rise 10% since the last measurement.
    const fairValues = Object.fromEntries(
      Object.entries(base.ledger.accountingSettings.fairValues).map(([k, v]) => [k, v * 1.1])
    ) as typeof base.ledger.accountingSettings.fairValues;
    const db: FarmDB = { ...base, ledger: { ...base.ledger, accountingSettings: { ...base.ledger.accountingSettings, fairValues } } };
    const lines = valuationLines(biologicalCounts(db, TODAY), db.ledger);
    const carrying = bioCarrying(db.ledger, TODAY);
    const { draft, gain } = fairValueEntry(lines, carrying, TODAY);
    const target = lines.reduce((t, l) => t + l.value, 0);
    const before = Object.values(carrying).reduce((t, v) => t + v, 0);
    expect(gain).toBe(target - before);
    expect(gain).toBeGreaterThan(0);
    expect(draft.lines.find((l) => l.account === ACC.FV_GAIN)?.credit).toBe(gain);
    const e = createEntry(db.ledger.journals, draft, db.ledger.accounts, settings, "t");
    const after = bioCarrying({ ...db.ledger, journals: [...db.ledger.journals, e] }, TODAY);
    expect(Object.values(after).reduce((t, v) => t + v, 0)).toBe(target);
  });
});
