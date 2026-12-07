// Demo general ledger: opening balances, fixed-asset register and history,
// then the automatic sync and month-end measurements — so the statements
// have realistic content on first load. Deterministic for a given day.

import { addDays, endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import type { FarmDB } from "@/lib/data/types";
import { ACC, DEFAULT_ACCOUNTS } from "./chartOfAccounts";
import { createEntry, toKobo, type EntryDraft } from "./ledger";
import { accumulatedDepreciation, consumptionAccountFor, inventoryAccountFor, syncLedger } from "./sync";
import { bioCarrying, biologicalCounts, eclEntry, eclRequired, fairValueEntry, openReceivables, valuationLines } from "./valuation";
import type { AccountingSettings, FixedAsset, JournalEntry, LedgerState } from "./types";

export const DEFAULT_ACCOUNTING_SETTINGS: Omit<AccountingSettings, "ledgerStartDate"> = {
  fiscalYearStartMonth: 1,
  lockedThrough: null,
  vatRegistered: false,
  vatRatePercent: 7.5,
  costToSellPercent: 5,
  fairValues: {
    LAYERS_LAYING: 6500,
    LAYERS_REARING: 3800,
    BROILERS: 4200,
    CATTLE_MATURE: 850000,
    CATTLE_YOUNG: 350000,
    SMALL_RUMINANTS: 95000,
  },
  eclRates: { current: 1, d30: 5, d60: 15, d90: 50 },
  defaultEquipmentLifeMonths: 60,
  lastSyncAt: null,
};

const SYSTEM = "System (opening balances)";

function fixedAssetRegister(): FixedAsset[] {
  const fa = (
    id: string,
    name: string,
    assetAccount: string,
    accumDepAccount: string,
    acquisitionDate: string,
    cost: number,
    usefulLifeMonths: number,
    residual = 0
  ): FixedAsset => ({
    id,
    name,
    assetAccount,
    accumDepAccount,
    acquisitionDate,
    cost: toKobo(cost),
    residualValue: toKobo(residual),
    usefulLifeMonths,
    method: "STRAIGHT_LINE",
  });
  return [
    fa("fa-land", "Farmland, Kuje (12 ha)", ACC.LAND, ACC.ACCDEP_BUILDINGS, "2020-03-02", 25_000_000, 0),
    fa("fa-pens", "Poultry houses & cattle pens", ACC.BUILDINGS, ACC.ACCDEP_BUILDINGS, "2021-01-15", 38_000_000, 300),
    fa("fa-equip", "Feeders, drinkers & cages", ACC.EQUIPMENT, ACC.ACCDEP_EQUIPMENT, "2022-06-10", 9_500_000, 84),
    fa("fa-solar", "Borehole & solar system", ACC.EQUIPMENT, ACC.ACCDEP_EQUIPMENT, "2024-02-01", 6_000_000, 120),
    fa("fa-truck", "Toyota Hilux pickup", ACC.VEHICLES, ACC.ACCDEP_VEHICLES, "2023-03-20", 14_000_000, 60, 2_000_000),
  ];
}

export function createLedgerSeed(db: Omit<FarmDB, "ledger">, now: Date): LedgerState {
  const today = now;
  const ledgerStart = format(endOfMonth(subMonths(startOfMonth(today), 6)), "yyyy-MM-dd");
  const logWindowStart = format(addDays(today, -21), "yyyy-MM-dd");
  const settings: AccountingSettings = { ...DEFAULT_ACCOUNTING_SETTINGS, ledgerStartDate: ledgerStart };
  const fixedAssets = fixedAssetRegister();
  let ledger: LedgerState = { accounts: DEFAULT_ACCOUNTS, journals: [], fixedAssets, bioValuations: [], accountingSettings: settings };
  const post = (draft: EntryDraft, at = now) => {
    ledger = { ...ledger, journals: [...ledger.journals, createEntry(ledger.journals, draft, ledger.accounts, settings, SYSTEM, at)] };
  };

  // ---- Opening balances
  const lines: EntryDraft["lines"] = [];
  const dr = (account: string, amount: number, memo?: string) => amount && lines.push({ account, debit: amount, credit: 0, memo });
  const cr = (account: string, amount: number, memo?: string) => amount && lines.push({ account, debit: 0, credit: amount, memo });
  const startMonth = ledgerStart.slice(0, 7);
  for (const a of fixedAssets) {
    dr(a.assetAccount, a.cost, a.name);
    cr(a.accumDepAccount, accumulatedDepreciation(a, startMonth), a.name);
  }
  // Flocks and herd carried at the previous measurement (prices ~6% lower than today).
  const bio = valuationLines(biologicalCounts(db, format(endOfMonth(subMonths(today, 1)), "yyyy-MM-dd")), ledger);
  for (const l of bio) dr(l.account, Math.round(l.value * 0.94), l.label);
  for (const item of db.inventory) {
    const acc = inventoryAccountFor(item.category);
    if (acc) dr(acc, toKobo(item.currentStock * item.unitCost), item.item);
  }
  dr(ACC.CASH, toKobo(650_000));
  dr(ACC.BANK, toKobo(8_500_000));
  cr(ACC.LOAN, toKobo(10_000_000), "Bank of Agriculture term loan");
  cr(ACC.SHARE_CAPITAL, toKobo(60_000_000));
  const net = lines.reduce((t, l) => t + l.debit - l.credit, 0);
  if (net > 0) cr(ACC.RETAINED, net, "Accumulated profits brought forward");
  else dr(ACC.RETAINED, -net, "Accumulated losses brought forward");
  post({ date: ledgerStart, memo: "Opening balances", source: "OPENING", sourceKey: "opening", lines });

  // ---- Inputs consumed before the farm started using the daily log (bought ≈ used each month)
  for (const p of db.procurement) {
    const d = format(p.date, "yyyy-MM-dd");
    const inv = inventoryAccountFor(p.category);
    if (!inv || p.status !== "DELIVERED" || d <= ledgerStart || d >= logWindowStart) continue;
    const amount = toKobo(p.totalAmount);
    const date = format(endOfMonth(p.date), "yyyy-MM-dd") < logWindowStart ? format(endOfMonth(p.date), "yyyy-MM-dd") : d;
    post({
      date,
      memo: `${p.item} consumed (before daily logbook)`,
      source: p.category === "FEED" ? "FEED" : "CONSUMABLES",
      sourceKey: `hist:${p.id}`,
      lines: [
        { account: consumptionAccountFor(p.category), debit: amount, credit: 0 },
        { account: inv, debit: 0, credit: amount },
      ],
    });
  }

  // ---- Automatic postings from operational records
  ledger = syncLedger({ ...db, ledger } as FarmDB, "System", now).ledger;

  // The demo stock register and purchase history don't match to the kobo.
  // Present that gap as the opening stock count, not as a current-month adjustment.
  ledger = {
    ...ledger,
    journals: ledger.journals.map((j) => {
      if (j.source !== "INVENTORY_ADJUSTMENT" || !j.sourceKey) return j;
      const category = j.sourceKey.split(":")[1]!;
      const inv = inventoryAccountFor(category)!;
      const amount = j.lines.reduce((t, l) => t + l.debit, 0);
      const surplus = j.lines.some((l) => l.account === inv && l.debit > 0);
      return {
        ...j,
        date: logWindowStart,
        source: "STOCK_COUNT" as const,
        sourceKey: `hist:opening-count:${category}`,
        basis: undefined,
        memo: `Opening stock count adjustment — ${category.toLowerCase()}`,
        lines: surplus
          ? [
              { account: inv, debit: amount, credit: 0 },
              { account: ACC.SHRINKAGE, debit: 0, credit: amount },
            ]
          : [
              { account: ACC.SHRINKAGE, debit: amount, credit: 0 },
              { account: inv, debit: 0, credit: amount },
            ],
      };
    }),
  };

  // ---- Month-end measurements for last month
  const lastMonthEnd = format(endOfMonth(subMonths(today, 1)), "yyyy-MM-dd");
  const fvLines = valuationLines(biologicalCounts(db, lastMonthEnd), ledger);
  const carrying = bioCarrying(ledger, lastMonthEnd);
  const fv = fairValueEntry(fvLines, carrying, lastMonthEnd);
  let fvEntry: JournalEntry | undefined;
  if (fv.draft.lines.length) {
    post(fv.draft);
    fvEntry = ledger.journals[ledger.journals.length - 1];
  }
  ledger = {
    ...ledger,
    bioValuations: [
      {
        id: `bv-${lastMonthEnd}`,
        date: lastMonthEnd,
        lines: fvLines,
        carryingBefore: carrying,
        gainOrLoss: fv.gain,
        entryId: fvEntry?.id,
        createdBy: "System",
        createdAt: now,
      },
    ],
  };
  const ecl = eclEntry(eclRequired(openReceivables(db as FarmDB, lastMonthEnd), settings.eclRates).total, ledger, lastMonthEnd);
  if (ecl) post(ecl);

  return ledger;
}
