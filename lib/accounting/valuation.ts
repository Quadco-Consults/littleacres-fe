// Period-end measurements:
//  • IAS 41 — biological assets at fair value less costs to sell
//  • IFRS 9 — expected credit loss allowance on trade receivables (simplified approach)

import { differenceInCalendarDays, differenceInMonths, format, parseISO } from "date-fns";
import type { FarmDB } from "@/lib/data/types";
import { ACC } from "./chartOfAccounts";
import { movements, naturalBalance, toKobo, type EntryDraft } from "./ledger";
import type { BioGroup, BioValuationLine, LedgerState } from "./types";

export const BIO_GROUP_LABELS: Record<BioGroup, string> = {
  LAYERS_LAYING: "Layers in lay",
  LAYERS_REARING: "Pullets (layers in rearing)",
  BROILERS: "Broilers",
  CATTLE_MATURE: "Cattle — mature (24 months +)",
  CATTLE_YOUNG: "Cattle — young stock",
  SMALL_RUMINANTS: "Goats & sheep",
};

export const BIO_GROUP_ACCOUNT: Record<BioGroup, string> = {
  LAYERS_LAYING: ACC.BIO_LAYERS,
  LAYERS_REARING: ACC.BIO_BROILERS,
  BROILERS: ACC.BIO_BROILERS,
  CATTLE_MATURE: ACC.BIO_LIVESTOCK,
  CATTLE_YOUNG: ACC.BIO_LIVESTOCK,
  SMALL_RUMINANTS: ACC.BIO_LIVESTOCK,
};

export const BIO_ACCOUNTS = [ACC.BIO_LAYERS, ACC.BIO_BROILERS, ACC.BIO_LIVESTOCK];

/** Head count per IAS 41 group on a date, from the batch and livestock registers. */
export function biologicalCounts(db: Pick<FarmDB, "batches" | "livestock" | "settings">, date: string): Record<BioGroup, number> {
  const on = parseISO(date);
  const counts: Record<BioGroup, number> = {
    LAYERS_LAYING: 0,
    LAYERS_REARING: 0,
    BROILERS: 0,
    CATTLE_MATURE: 0,
    CATTLE_YOUNG: 0,
    SMALL_RUMINANTS: 0,
  };
  for (const b of db.batches) {
    if (b.status !== "ACTIVE" || b.arrivalDate > on) continue;
    if (b.type === "BROILER") counts.BROILERS += b.currentCount;
    else {
      const weeks = differenceInCalendarDays(on, b.arrivalDate) / 7;
      if (weeks >= db.settings.layerMaturityWeeks) counts.LAYERS_LAYING += b.currentCount;
      else counts.LAYERS_REARING += b.currentCount;
    }
  }
  for (const a of db.livestock) {
    if (a.status !== "ACTIVE" || a.acquisitionDate > on) continue;
    if (a.type === "CATTLE") {
      if (differenceInMonths(on, a.dateOfBirth) >= 24) counts.CATTLE_MATURE++;
      else counts.CATTLE_YOUNG++;
    } else counts.SMALL_RUMINANTS++;
  }
  return counts;
}

export function valuationLines(counts: Record<BioGroup, number>, ledger: LedgerState): BioValuationLine[] {
  const s = ledger.accountingSettings;
  return (Object.keys(BIO_GROUP_LABELS) as BioGroup[]).map((group) => {
    const fv = s.fairValues[group] ?? 0;
    const quantity = counts[group];
    return {
      group,
      label: BIO_GROUP_LABELS[group],
      account: BIO_GROUP_ACCOUNT[group],
      quantity,
      fairValuePerHead: fv,
      costToSellPercent: s.costToSellPercent,
      value: toKobo(quantity * fv * (1 - s.costToSellPercent / 100)),
    };
  });
}

/** Carrying amount of each biological-asset account in the ledger on a date. */
export function bioCarrying(ledger: LedgerState, date: string): Record<string, number> {
  const m = movements(ledger.journals, { to: date });
  const out: Record<string, number> = {};
  for (const code of BIO_ACCOUNTS) {
    const acc = ledger.accounts.find((a) => a.code === code)!;
    out[code] = naturalBalance(acc, m.get(code));
  }
  return out;
}

/** The remeasurement journal: each account to fair value less costs to sell, difference to P&L (IAS 41.26). */
export function fairValueEntry(lines: BioValuationLine[], carrying: Record<string, number>, date: string): { draft: EntryDraft; gain: number } {
  const target: Record<string, number> = {};
  for (const l of lines) target[l.account] = (target[l.account] ?? 0) + l.value;
  const jl = [];
  let gain = 0;
  for (const code of BIO_ACCOUNTS) {
    const diff = (target[code] ?? 0) - (carrying[code] ?? 0);
    if (!diff) continue;
    gain += diff;
    jl.push(diff > 0 ? { account: code, debit: diff, credit: 0 } : { account: code, debit: 0, credit: -diff });
  }
  if (gain) jl.push(gain > 0 ? { account: ACC.FV_GAIN, debit: 0, credit: gain } : { account: ACC.FV_GAIN, debit: -gain, credit: 0 });
  return {
    gain,
    draft: {
      date,
      memo: `Biological assets remeasured to fair value less costs to sell (IAS 41) — ${date}`,
      source: "FAIR_VALUE",
      sourceKey: `fv:${date}`,
      lines: jl,
    },
  };
}

// --------------------------------------------------------------------- ECL

export type AgeBucket = "current" | "d30" | "d60" | "d90";
export const AGE_BUCKET_LABELS: Record<AgeBucket, string> = {
  current: "0–30 days",
  d30: "31–60 days",
  d60: "61–90 days",
  d90: "Over 90 days",
};

export function bucketFor(days: number): AgeBucket {
  return days <= 30 ? "current" : days <= 60 ? "d30" : days <= 90 ? "d60" : "d90";
}

export interface OpenItem {
  id: string;
  party: string;
  reference: string;
  date: string;
  /** kobo */
  amount: number;
  days: number;
  bucket: AgeBucket;
  href: string;
}

/** Unpaid customer balances: pending sales and delivered-but-unpaid orders. */
export function openReceivables(db: FarmDB, asOf: string): OpenItem[] {
  const on = parseISO(asOf);
  const items: OpenItem[] = [];
  for (const s of db.sales) {
    if (s.status !== "PENDING") continue;
    const date = format(s.date, "yyyy-MM-dd");
    if (date > asOf) continue;
    const days = Math.max(0, differenceInCalendarDays(on, s.date));
    items.push({ id: s.id, party: s.customer, reference: `Sale · ${s.type === "BIRDS" ? "birds" : "eggs"}`, date, amount: toKobo(s.totalAmount), days, bucket: bucketFor(days), href: "/sales" });
  }
  for (const o of db.orders) {
    if (o.orderStatus !== "DELIVERED" || o.paymentStatus === "CONFIRMED") continue;
    const d = o.deliveryDate ?? o.orderDate;
    const date = format(d, "yyyy-MM-dd");
    if (date > asOf) continue;
    const days = Math.max(0, differenceInCalendarDays(on, d));
    items.push({ id: o.id, party: o.customerName, reference: `Order ${o.orderNumber}`, date, amount: toKobo(o.total), days, bucket: bucketFor(days), href: "/orders" });
  }
  return items.sort((a, b) => b.days - a.days);
}

/** Unpaid supplier balances: delivered purchases not yet paid. */
export function openPayables(db: FarmDB, asOf: string): OpenItem[] {
  const on = parseISO(asOf);
  return db.procurement
    .filter((p) => p.status === "DELIVERED" && p.paymentStatus !== "PAID" && format(p.date, "yyyy-MM-dd") <= asOf)
    .map((p) => {
      const days = Math.max(0, differenceInCalendarDays(on, p.date));
      return {
        id: p.id,
        party: p.supplier,
        reference: p.item,
        date: format(p.date, "yyyy-MM-dd"),
        amount: toKobo(p.totalAmount),
        days,
        bucket: bucketFor(days),
        href: "/procurement",
      };
    })
    .sort((a, b) => b.days - a.days);
}

export function eclRequired(items: OpenItem[], rates: LedgerState["accountingSettings"]["eclRates"]) {
  const byBucket: Record<AgeBucket, { gross: number; allowance: number }> = {
    current: { gross: 0, allowance: 0 },
    d30: { gross: 0, allowance: 0 },
    d60: { gross: 0, allowance: 0 },
    d90: { gross: 0, allowance: 0 },
  };
  for (const i of items) {
    byBucket[i.bucket].gross += i.amount;
  }
  let total = 0;
  for (const b of Object.keys(byBucket) as AgeBucket[]) {
    byBucket[b].allowance = Math.round((byBucket[b].gross * rates[b]) / 100);
    total += byBucket[b].allowance;
  }
  return { byBucket, total };
}

export function eclEntry(required: number, ledger: LedgerState, date: string): EntryDraft | null {
  const acc = ledger.accounts.find((a) => a.code === ACC.ECL)!;
  const current = naturalBalance(acc, movements(ledger.journals, { to: date }).get(ACC.ECL));
  const diff = required - current;
  if (!diff) return null;
  return {
    date,
    memo: `Expected credit loss allowance updated (IFRS 9 simplified approach) — ${date}`,
    source: "ECL",
    sourceKey: `ecl:${date}`,
    lines:
      diff > 0
        ? [
            { account: ACC.ECL_EXP, debit: diff, credit: 0 },
            { account: ACC.ECL, debit: 0, credit: diff },
          ]
        : [
            { account: ACC.ECL, debit: -diff, credit: 0 },
            { account: ACC.ECL_EXP, debit: 0, credit: -diff },
          ],
  };
}
