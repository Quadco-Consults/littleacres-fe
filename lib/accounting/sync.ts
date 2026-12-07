// Automatic posting: derive the journal entries that operational records
// imply (sales, orders, purchases, feed use, consumables, stock counts,
// depreciation, inventory true-up) and reconcile them with the ledger.
//
// Idempotent: each source record has a stable `sourceKey` and a `basis`
// fingerprint of the data it was built from. Unchanged sources are left
// alone; changed sources are reversed and re-posted; deleted sources are
// reversed. Nothing is ever edited in place, so the audit trail is complete.

import { addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import type { FarmDB, InventoryItem } from "@/lib/data/types";
import { ACC } from "./chartOfAccounts";
import { createEntry, firstOpenDate, isLocked, movements, naturalBalance, reverseEntry, toKobo, type EntryDraft } from "./ledger";
import type { Account, AccountingSettings, FixedAsset, JournalEntry, JournalLine, LedgerState } from "./types";

const key = (d: Date | string) => (typeof d === "string" ? d.slice(0, 10) : format(d, "yyyy-MM-dd"));
const dr = (account: string, amount: number, memo?: string): JournalLine => ({ account, debit: amount, credit: 0, memo });
const cr = (account: string, amount: number, memo?: string): JournalLine => ({ account, debit: 0, credit: amount, memo });

// ---------------------------------------------------------------- mappings

export function cashAccountFor(method: string | undefined): string {
  switch (method) {
    case "CASH":
    case "CASH_ON_DELIVERY":
      return ACC.CASH;
    case "POS":
    case "MOBILE_MONEY":
    case "PAYSTACK":
      return ACC.POS;
    default:
      return ACC.BANK;
  }
}

/** Inventory categories tracked in the general ledger (IAS 2). */
export const STOCK_CATEGORIES = ["FEED", "MEDICINE", "SUPPLIES"] as const;

export function inventoryAccountFor(category: string): string | null {
  switch (category) {
    case "FEED":
      return ACC.INV_FEED;
    case "MEDICINE":
      return ACC.INV_VET;
    case "SUPPLIES":
      return ACC.INV_SUPPLIES;
    default:
      return null;
  }
}

export function consumptionAccountFor(category: string): string {
  return category === "FEED" ? ACC.FEED_EXP : category === "MEDICINE" ? ACC.VET_EXP : ACC.SUPPLIES_EXP;
}

/** Where a delivered purchase is debited. */
export function purchaseAccountFor(category: string): string {
  return (
    inventoryAccountFor(category) ??
    ({ EQUIPMENT: ACC.EQUIPMENT, CHICKS: ACC.BIO_BROILERS, LIVESTOCK: ACC.BIO_LIVESTOCK } as Record<string, string>)[category] ??
    ACC.OTHER_EXP
  );
}

const REVENUE_BY_PRODUCT: Record<string, string> = {
  EGGS: ACC.REV_EGGS,
  POULTRY: ACC.REV_BIRDS,
  MILK: ACC.REV_MILK,
};

function feedItemFor(batchType: string, inventory: InventoryItem[]) {
  const word = batchType === "LAYER" ? "layer" : "broiler";
  return (
    inventory.find((i) => i.category === "FEED" && i.item.toLowerCase().includes(word)) ??
    inventory.find((i) => i.category === "FEED")
  );
}

// ------------------------------------------------------------ desired set

export interface Desired extends EntryDraft {
  sourceKey: string;
  basis: string;
}

function salesEntries(db: FarmDB): Desired[] {
  const out: Desired[] = [];
  for (const s of db.sales) {
    const amount = toKobo(s.totalAmount);
    if (amount <= 0) continue;
    const rev = s.type === "BIRDS" ? ACC.REV_BIRDS : ACC.REV_EGGS;
    const what = `${s.quantity.toLocaleString("en-NG")} ${s.type === "BIRDS" ? "birds" : "crates"} to ${s.customer}`;
    out.push({
      sourceKey: `sale:${s.id}`,
      basis: `${amount}|${key(s.date)}|${s.type}`,
      date: key(s.date),
      memo: `Sale — ${what}`,
      source: "SALE",
      lines: [dr(ACC.AR, amount, s.customer), cr(rev, amount)],
    });
    if (s.status === "PAID") {
      const cash = cashAccountFor(s.paymentMethod);
      out.push({
        sourceKey: `sale:${s.id}:receipt`,
        basis: `${amount}|${key(s.date)}|${cash}`,
        date: key(s.date),
        memo: `Receipt — ${s.customer}`,
        source: "RECEIPT",
        lines: [dr(cash, amount), cr(ACC.AR, amount, s.customer)],
      });
    }
  }
  return out;
}

/** IFRS 15: revenue when the order is delivered (control passes); payments before delivery are contract liabilities. */
function orderEntries(db: FarmDB): Desired[] {
  const out: Desired[] = [];
  const categoryOf = new Map(db.products.map((p) => [p.id, p.category]));
  for (const o of db.orders) {
    const delivered = o.orderStatus === "DELIVERED";
    const paid = o.paymentStatus === "CONFIRMED";
    const total = toKobo(o.total);
    if (total <= 0) continue;
    if (delivered) {
      const date = key(o.deliveryDate ?? o.orderDate);
      const lines: JournalLine[] = [dr(ACC.AR, total, o.customerName)];
      for (const item of o.items) {
        lines.push(cr(REVENUE_BY_PRODUCT[categoryOf.get(item.productId) ?? ""] ?? ACC.REV_OTHER, toKobo(item.total), item.productName));
      }
      if (o.deliveryFee) lines.push(cr(ACC.REV_OTHER, toKobo(o.deliveryFee), "Delivery fee"));
      // Absorb any rounding difference between item totals and the order total.
      const diff = total - lines.slice(1).reduce((t, l) => t + l.credit, 0);
      if (diff) lines.push(diff > 0 ? cr(ACC.REV_OTHER, diff, "Rounding") : dr(ACC.REV_OTHER, -diff, "Rounding"));
      out.push({
        sourceKey: `order:${o.id}:revenue`,
        basis: `${total}|${date}|${o.items.map((i) => `${i.productId}:${i.total}`).join(",")}`,
        date,
        memo: `Order ${o.orderNumber} delivered — ${o.customerName}`,
        source: "ORDER",
        lines,
      });
    }
    if (paid) {
      const cash = cashAccountFor(o.paymentMethod);
      const against = delivered ? ACC.AR : ACC.CONTRACT_LIAB;
      const date = key(o.orderDate);
      out.push({
        sourceKey: `order:${o.id}:receipt`,
        basis: `${total}|${date}|${cash}|${against}`,
        date,
        memo: `Payment for order ${o.orderNumber}${delivered ? "" : " (before delivery)"}`,
        source: "RECEIPT",
        lines: [dr(cash, total), cr(against, total, o.customerName)],
      });
    }
  }
  return out;
}

function purchaseEntries(db: FarmDB, settings: AccountingSettings): Desired[] {
  const out: Desired[] = [];
  for (const p of db.procurement) {
    const total = toKobo(p.totalAmount);
    if (total <= 0) continue;
    const delivered = p.status === "DELIVERED";
    if (delivered) {
      const account = purchaseAccountFor(p.category);
      const vat = settings.vatRegistered ? total - Math.round((total * 100) / (100 + settings.vatRatePercent)) : 0;
      out.push({
        sourceKey: `purchase:${p.id}`,
        basis: `${total}|${key(p.date)}|${account}|${vat}`,
        date: key(p.date),
        memo: `Purchase — ${p.quantity.toLocaleString("en-NG")} × ${p.item} from ${p.supplier}`,
        source: "PURCHASE",
        lines: [dr(account, total - vat, p.item), ...(vat ? [dr(ACC.INPUT_VAT, vat)] : []), cr(ACC.AP, total, p.supplier)],
      });
    }
    if (p.paymentStatus === "PAID") {
      const against = delivered ? ACC.AP : ACC.PREPAYMENTS;
      out.push({
        sourceKey: `purchase:${p.id}:payment`,
        basis: `${total}|${key(p.date)}|${against}`,
        date: key(p.date),
        memo: `Payment to ${p.supplier}${delivered ? "" : " (advance)"}`,
        source: "PAYMENT",
        lines: [dr(against, total, p.supplier), cr(ACC.BANK, total)],
      });
    }
  }
  return out;
}

/** Feed used per day, from the poultry logbook, at the feed item's cost when first recorded. */
function feedEntries(db: FarmDB): Desired[] {
  const byDate = new Map<string, typeof db.dailyLogs>();
  for (const l of db.dailyLogs) if (l.feedKg > 0) byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  const out: Desired[] = [];
  const kgPerBag = db.settings.kgPerBag || 25;
  for (const [date, logs] of byDate) {
    const lines: JournalLine[] = [];
    for (const l of logs) {
      const batch = db.batches.find((b) => b.id === l.batchId);
      const item = feedItemFor(batch?.type ?? "LAYER", db.inventory);
      const perKg = (item?.unitCost ?? db.settings.feedPricePerBag) / kgPerBag;
      const amount = toKobo(l.feedKg * perKg);
      const memo = `${batch?.batchCode ?? "Batch"} — ${l.feedKg} kg`;
      lines.push(dr(ACC.FEED_EXP, amount, memo), cr(ACC.INV_FEED, amount, memo));
    }
    out.push({
      sourceKey: `feed:${date}`,
      // Quantities only: a later price change must not rewrite history.
      basis: logs
        .map((l) => `${l.batchId}:${l.feedKg}`)
        .sort()
        .join(","),
      date,
      memo: `Feed consumed — daily log ${date}`,
      source: "FEED",
      lines,
    });
  }
  return out;
}

function consumableEntries(db: FarmDB): Desired[] {
  const out: Desired[] = [];
  for (const day of db.farmDayLogs) {
    const lines: JournalLine[] = [];
    for (const u of day.itemUsage) {
      const item = db.inventory.find((i) => i.id === u.itemId);
      const inv = item && inventoryAccountFor(item.category);
      if (!item || !inv || u.quantity <= 0) continue;
      const amount = toKobo(u.quantity * item.unitCost);
      const memo = `${u.quantity} ${item.unit} ${item.item}${u.purpose ? ` — ${u.purpose}` : ""}`;
      lines.push(dr(consumptionAccountFor(item.category), amount, memo), cr(inv, amount, memo));
    }
    if (!lines.length) continue;
    out.push({
      sourceKey: `usage:${day.date}`,
      basis: day.itemUsage
        .map((u) => `${u.itemId}:${u.quantity}`)
        .sort()
        .join(","),
      date: day.date,
      memo: `Medicine & supplies used — ${day.date}`,
      source: "CONSUMABLES",
      lines,
    });
  }
  return out;
}

/** Applied stock counts: shortages are written off, surpluses brought back in. */
function stockCountEntries(db: FarmDB): Desired[] {
  const out: Desired[] = [];
  for (const r of db.reconciliations) {
    if (r.status !== "COMPLETED") continue;
    const lines: JournalLine[] = [];
    for (const l of r.lines) {
      const inv = inventoryAccountFor(l.category);
      const amount = toKobo(Math.abs(l.varianceValue));
      if (!inv || !amount) continue;
      const memo = `${l.itemName}: ${l.variance > 0 ? "+" : ""}${l.variance} ${l.unit}`;
      lines.push(
        ...(l.variance < 0
          ? [dr(ACC.SHRINKAGE, amount, memo), cr(inv, amount, memo)]
          : [dr(inv, amount, memo), cr(ACC.SHRINKAGE, amount, memo)])
      );
    }
    if (!lines.length) continue;
    out.push({
      sourceKey: `count:${r.id}`,
      basis: r.lines.map((l) => `${l.itemId}:${l.variance}:${l.varianceValue}`).join(","),
      date: r.date,
      memo: `Stock count ${r.date} — variances applied`,
      source: "STOCK_COUNT",
      lines,
    });
  }
  return out;
}

// ------------------------------------------------------------- depreciation

/** Straight-line monthly charge, capped so the asset never goes below residual value. */
export function depreciationSchedule(asset: FixedAsset, throughMonth: string, fromMonth?: string): { month: string; amount: number }[] {
  if (asset.usefulLifeMonths <= 0) return [];
  const depreciable = asset.cost - asset.residualValue;
  if (depreciable <= 0) return [];
  const monthly = Math.round(depreciable / asset.usefulLifeMonths);
  const first = startOfMonth(addMonths(parseISO(asset.acquisitionDate), 1));
  const out: { month: string; amount: number }[] = [];
  let accumulated = 0;
  for (let i = 0; i < asset.usefulLifeMonths; i++) {
    const m = addMonths(first, i);
    const month = format(m, "yyyy-MM");
    if (month > throughMonth) break;
    if (asset.disposedOn && month > asset.disposedOn.slice(0, 7)) break;
    const amount = i === asset.usefulLifeMonths - 1 ? depreciable - accumulated : Math.min(monthly, depreciable - accumulated);
    accumulated += amount;
    if (!fromMonth || month >= fromMonth) out.push({ month, amount });
  }
  return out;
}

export function accumulatedDepreciation(asset: FixedAsset, throughMonth: string) {
  return depreciationSchedule(asset, throughMonth).reduce((t, r) => t + r.amount, 0);
}

function depreciationEntries(ledger: LedgerState, today: Date): Desired[] {
  const lastClosedMonth = format(addMonths(startOfMonth(today), -1), "yyyy-MM");
  const startMonth = ledger.accountingSettings.ledgerStartDate.slice(0, 7);
  const byMonth = new Map<string, { asset: FixedAsset; amount: number }[]>();
  for (const asset of ledger.fixedAssets) {
    for (const row of depreciationSchedule(asset, lastClosedMonth)) {
      if (row.month <= startMonth) continue; // covered by the opening balance
      byMonth.set(row.month, [...(byMonth.get(row.month) ?? []), { asset, amount: row.amount }]);
    }
  }
  return [...byMonth].map(([month, rows]) => ({
    sourceKey: `dep:${month}`,
    basis: rows.map((r) => `${r.asset.id}:${r.amount}`).join(","),
    date: format(endOfMonth(parseISO(`${month}-01`)), "yyyy-MM-dd"),
    memo: `Depreciation — ${format(parseISO(`${month}-01`), "MMMM yyyy")}`,
    source: "DEPRECIATION" as const,
    lines: rows.flatMap((r) => [dr(ACC.DEPRECIATION, r.amount, r.asset.name), cr(r.asset.accumDepAccount, r.amount, r.asset.name)]),
  }));
}

/** Equipment bought through procurement is added to the fixed-asset register automatically. */
function syncFixedAssets(db: FarmDB, ledger: LedgerState): FixedAsset[] {
  const life = ledger.accountingSettings.defaultEquipmentLifeMonths;
  const wanted = new Map<string, FarmDB["procurement"][number]>(
    db.procurement
      .filter((p) => p.category === "EQUIPMENT" && p.status === "DELIVERED")
      .map((p) => [`purchase:${p.id}`, p] as const)
  );
  const kept = ledger.fixedAssets.filter((a) => !a.sourceKey || wanted.has(a.sourceKey) || a.disposedOn);
  for (const [sourceKey, p] of wanted) {
    const index = kept.findIndex((a) => a.sourceKey === sourceKey);
    const cost = toKobo(p.totalAmount);
    if (index >= 0) {
      const existing = kept[index]!;
      // Never mutate: the old object is still part of the current store snapshot.
      if (existing.cost !== cost || existing.acquisitionDate !== key(p.date)) {
        kept[index] = { ...existing, cost, acquisitionDate: key(p.date), name: `${p.item} (${p.quantity})` };
      }
      continue;
    }
    kept.push({
      id: `fa-${p.id}`,
      name: `${p.item} (${p.quantity})`,
      assetAccount: ACC.EQUIPMENT,
      accumDepAccount: ACC.ACCDEP_EQUIPMENT,
      acquisitionDate: key(p.date),
      cost,
      residualValue: 0,
      usefulLifeMonths: life,
      method: "STRAIGHT_LINE",
      sourceKey,
      notes: `From purchase ${p.supplier}`,
    });
  }
  return kept;
}

// -------------------------------------------------------- inventory true-up

/**
 * Brings the inventory GL accounts to the stock-ledger value. Catches
 * movements no record explains (usage recorded on the Inventory page, unit
 * cost changes). Shortfalls are expensed as consumption; surpluses are held
 * in "Goods received not invoiced" for the accountant to clear.
 */
function inventoryTrueUp(db: FarmDB, journals: JournalEntry[], accounts: Account[], today: Date): Desired[] {
  const month = format(today, "yyyy-MM");
  const out: Desired[] = [];
  for (const category of STOCK_CATEGORIES) {
    const acc = inventoryAccountFor(category)!;
    const account = accounts.find((a) => a.code === acc)!;
    const sourceKey = `inv-adjust:${category}:${month}`;
    // Exclude only this month's live true-up; reversed pairs net to zero anyway.
    const others = journals.filter((j) => !(j.sourceKey === sourceKey && !j.reversedBy && !j.reversalOf));
    const gl = naturalBalance(account, movements(others).get(acc));
    const target = db.inventory.filter((i) => i.category === category).reduce((t, i) => t + toKobo(i.currentStock * i.unitCost), 0);
    const diff = target - gl;
    if (Math.abs(diff) < 100) continue;
    const label = category === "FEED" ? "feed" : category === "MEDICINE" ? "veterinary" : "supplies";
    out.push({
      sourceKey,
      basis: String(diff),
      date: key(today),
      memo:
        diff < 0
          ? `Inventory adjustment — ${label} used or revalued outside the logbook (${format(today, "MMM yyyy")})`
          : `Inventory adjustment — ${label} stock with no purchase record (${format(today, "MMM yyyy")})`,
      source: "INVENTORY_ADJUSTMENT",
      lines: diff < 0 ? [dr(consumptionAccountFor(category), -diff), cr(acc, -diff)] : [dr(acc, diff), cr(ACC.GRNI, diff)],
    });
  }
  return out;
}

// --------------------------------------------------------------- reconcile

export interface SyncResult {
  ledger: LedgerState;
  posted: number;
  reversed: number;
  unchanged: number;
}

const AUTO_PREFIXES = ["sale:", "order:", "purchase:", "feed:", "usage:", "count:", "dep:"];

function reconcile(
  ledger: LedgerState,
  desired: Desired[],
  inScope: (sourceKey: string) => boolean,
  user: string,
  counts: { posted: number; reversed: number; unchanged: number }
): LedgerState {
  const settings = ledger.accountingSettings;
  let journals = ledger.journals;
  const active = new Map<string, JournalEntry>();
  for (const j of journals) if (j.sourceKey && !j.reversedBy && !j.reversalOf && inScope(j.sourceKey)) active.set(j.sourceKey, j);
  const wanted = new Set(desired.map((d) => d.sourceKey));
  const accounts = ledger.accounts.map((a) => ({ ...a, active: true }));

  for (const d of desired) {
    const existing = active.get(d.sourceKey);
    if (existing && existing.basis === d.basis) {
      counts.unchanged++;
      continue;
    }
    if (existing) {
      journals = reverseEntry(journals, existing, accounts, settings, user, "source record changed").journals;
      counts.reversed++;
    }
    const locked = isLocked(d.date, settings);
    const draft: EntryDraft = locked ? { ...d, date: firstOpenDate(settings), memo: `Prior-period adjustment (${d.date}): ${d.memo}` } : d;
    if (!draft.lines.some((l) => l.debit || l.credit)) continue;
    journals = [...journals, createEntry(journals, draft, accounts, settings, user)];
    counts.posted++;
  }
  for (const [sourceKey, entry] of active) {
    if (wanted.has(sourceKey)) continue;
    journals = reverseEntry(journals, entry, accounts, settings, user, "source record deleted").journals;
    counts.reversed++;
  }
  return { ...ledger, journals };
}

/** Bring the ledger in line with operational data. */
export function syncLedger(db: FarmDB, user: string, today = new Date(), opts: { includeStockTrueUp?: boolean } = {}): SyncResult {
  const { includeStockTrueUp = true } = opts;
  const counts = { posted: 0, reversed: 0, unchanged: 0 };
  let ledger: LedgerState = { ...db.ledger, fixedAssets: syncFixedAssets(db, db.ledger) };

  const desired = [
    ...salesEntries(db),
    ...orderEntries(db),
    ...purchaseEntries(db, ledger.accountingSettings),
    ...feedEntries(db),
    ...consumableEntries(db),
    ...stockCountEntries(db),
    ...depreciationEntries(ledger, today),
  ];
  ledger = reconcile(ledger, desired, (k) => AUTO_PREFIXES.some((p) => k.startsWith(p)), user, counts);

  // Second pass: true-up uses the ledger after everything else has posted.
  // Background syncs skip it so routine stock edits don't churn adjustments;
  // it runs when the accountant reconciles stock.
  const month = format(today, "yyyy-MM");
  if (includeStockTrueUp) ledger = reconcile(
    ledger,
    inventoryTrueUp(db, ledger.journals, ledger.accounts, today),
    (k) => k.startsWith("inv-adjust:") && k.endsWith(`:${month}`),
    user,
    counts
  );

  return { ledger: { ...ledger, accountingSettings: { ...ledger.accountingSettings, lastSyncAt: today } }, ...counts };
}
