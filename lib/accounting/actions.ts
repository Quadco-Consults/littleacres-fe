"use client";

// Store-bound accounting operations used by the UI. Every function validates
// first and throws an Error with a user-readable message on failure.

import { format } from "date-fns";
import { getDB, updateDB, newId } from "@/lib/store";
import type { FarmDB } from "@/lib/data/types";
import { ACC } from "./chartOfAccounts";
import { createEntry, movements, naturalBalance, reverseEntry, toKobo, validateEntry, type EntryDraft } from "./ledger";
import { accumulatedDepreciation, syncLedger, type SyncResult } from "./sync";
import { bioCarrying, biologicalCounts, eclEntry, eclRequired, fairValueEntry, openReceivables, valuationLines } from "./valuation";
import type { Account, AccountingSettings, BioValuation, FixedAsset, JournalEntry, LedgerState } from "./types";

function user(db: FarmDB) {
  return db.session?.name ?? "System";
}

function setLedger(db: FarmDB, ledger: LedgerState): FarmDB {
  return { ...db, ledger };
}

/** Post everything the operational records imply. Safe to call any time. */
export function syncAccounts(opts: { includeStockTrueUp?: boolean } = {}): Omit<SyncResult, "ledger"> {
  let out: Omit<SyncResult, "ledger"> = { posted: 0, reversed: 0, unchanged: 0 };
  updateDB((db) => {
    const r = syncLedger(db, "Auto-posting", new Date(), opts);
    out = { posted: r.posted, reversed: r.reversed, unchanged: r.unchanged };
    if (r.posted || r.reversed) return setLedger(db, r.ledger);
    // Nothing to post: still record the check, but at most once a minute to avoid needless writes.
    const last = db.ledger.accountingSettings.lastSyncAt;
    if (last && Date.now() - new Date(last).getTime() < 60_000) return db;
    return setLedger(db, { ...db.ledger, accountingSettings: { ...db.ledger.accountingSettings, lastSyncAt: new Date() } });
  });
  return out;
}

export function checkJournal(draft: EntryDraft): string[] {
  const { ledger } = getDB();
  return validateEntry(draft, ledger.accounts, ledger.accountingSettings);
}

export function postJournal(draft: EntryDraft): JournalEntry {
  let posted: JournalEntry | null = null;
  updateDB((db) => {
    const l = db.ledger;
    posted = createEntry(l.journals, draft, l.accounts, l.accountingSettings, user(db));
    return setLedger(db, { ...l, journals: [...l.journals, posted] });
  });
  return posted!;
}

export function reverseJournal(id: string, reason: string, date?: string): JournalEntry {
  let reversal: JournalEntry | null = null;
  updateDB((db) => {
    const l = db.ledger;
    const original = l.journals.find((j) => j.id === id);
    if (!original) throw new Error("Journal not found.");
    if (original.sourceKey && !original.sourceKey.startsWith("manual") && original.source !== "FAIR_VALUE" && original.source !== "ECL")
      throw new Error("This entry was posted automatically. Change or delete the source record (sale, purchase, log) instead.");
    const r = reverseEntry(l.journals, original, l.accounts, l.accountingSettings, user(db), reason, date);
    reversal = r.reversal;
    return setLedger(db, { ...l, journals: r.journals });
  });
  return reversal!;
}

// ------------------------------------------------------------- accounts

export function saveAccount(account: Account, isNew: boolean) {
  updateDB((db) => {
    const l = db.ledger;
    if (!/^\d{4}$/.test(account.code)) throw new Error("Account codes are 4 digits.");
    if (!account.name.trim()) throw new Error("Enter an account name.");
    const exists = l.accounts.some((a) => a.code === account.code);
    if (isNew && exists) throw new Error(`Code ${account.code} is already used.`);
    const prev = l.accounts.find((a) => a.code === account.code);
    if (prev?.system && !account.active) throw new Error("System accounts are used by automatic posting and can’t be deactivated.");
    if (prev && prev.class !== account.class && l.journals.some((j) => j.lines.some((x) => x.account === account.code)))
      throw new Error("This account has postings, so its class can’t change.");
    const accounts = isNew ? [...l.accounts, account] : l.accounts.map((a) => (a.code === account.code ? { ...a, ...account, system: a.system } : a));
    return setLedger(db, { ...l, accounts: accounts.sort((a, b) => a.code.localeCompare(b.code)) });
  });
}

// ------------------------------------------------------------- settings

export function updateAccountingSettings(patch: Partial<AccountingSettings>) {
  updateDB((db) => setLedger(db, { ...db.ledger, accountingSettings: { ...db.ledger.accountingSettings, ...patch } }));
}

/** Lock all periods up to and including `through` (yyyy-MM-dd). */
export function lockPeriod(through: string | null) {
  updateAccountingSettings({ lockedThrough: through });
}

// ----------------------------------------------------- IAS 41 measurement

export function previewFairValue(date: string) {
  const db = getDB();
  const lines = valuationLines(biologicalCounts(db, date), db.ledger);
  const carrying = bioCarrying(db.ledger, date);
  return { lines, carrying, ...fairValueEntry(lines, carrying, date) };
}

export function runFairValue(date: string): BioValuation {
  let valuation: BioValuation | null = null;
  updateDB((db) => {
    let l = db.ledger;
    const lines = valuationLines(biologicalCounts(db, date), l);
    const carrying = bioCarrying(l, date);
    const { draft, gain } = fairValueEntry(lines, carrying, date);
    let entryId: string | undefined;
    if (draft.lines.length) {
      const e = createEntry(l.journals, { ...draft, sourceKey: `fv:${date}:${newId("m")}` }, l.accounts, l.accountingSettings, user(db));
      l = { ...l, journals: [...l.journals, e] };
      entryId = e.id;
    }
    valuation = { id: newId("bv"), date, lines, carryingBefore: carrying, gainOrLoss: gain, entryId, createdBy: user(db), createdAt: new Date() };
    return setLedger(db, { ...l, bioValuations: [...l.bioValuations, valuation] });
  });
  return valuation!;
}

// --------------------------------------------------------------- IFRS 9

export function previewECL(date: string) {
  const db = getDB();
  const items = openReceivables(db, date);
  const req = eclRequired(items, db.ledger.accountingSettings.eclRates);
  const acc = db.ledger.accounts.find((a) => a.code === ACC.ECL)!;
  const current = naturalBalance(acc, movements(db.ledger.journals, { to: date }).get(ACC.ECL));
  return { items, ...req, current, adjustment: req.total - current };
}

export function runECL(date: string): JournalEntry | null {
  let posted: JournalEntry | null = null;
  updateDB((db) => {
    const l = db.ledger;
    const req = eclRequired(openReceivables(db, date), l.accountingSettings.eclRates);
    const draft = eclEntry(req.total, l, date);
    if (!draft) return db;
    posted = createEntry(l.journals, { ...draft, sourceKey: `ecl:${date}:${newId("m")}` }, l.accounts, l.accountingSettings, user(db));
    return setLedger(db, { ...l, journals: [...l.journals, posted] });
  });
  return posted;
}

// --------------------------------------------------- fixed-asset register

export function saveFixedAsset(asset: FixedAsset) {
  updateDB((db) => {
    const l = db.ledger;
    if (!asset.name.trim()) throw new Error("Enter the asset name.");
    if (asset.cost <= 0) throw new Error("Cost must be more than zero.");
    if (asset.residualValue < 0 || asset.residualValue >= asset.cost) throw new Error("Residual value must be less than cost.");
    const exists = l.fixedAssets.some((a) => a.id === asset.id);
    if (exists) {
      const prev = l.fixedAssets.find((a) => a.id === asset.id)!;
      const depreciated = accumulatedDepreciation(prev, format(new Date(), "yyyy-MM")) > 0;
      if (depreciated && (prev.cost !== asset.cost || prev.acquisitionDate !== asset.acquisitionDate))
        throw new Error("Depreciation has been charged. Cost and acquisition date can’t change — dispose and re-add if it was wrong.");
      return setLedger(db, { ...l, fixedAssets: l.fixedAssets.map((a) => (a.id === asset.id ? asset : a)) });
    }
    return setLedger(db, { ...l, fixedAssets: [...l.fixedAssets, asset] });
  });
}

/**
 * Add an asset bought outside procurement (e.g. paid directly from the bank) and post the purchase:
 * Dr PPE, Cr bank / payables.
 */
export function acquireFixedAsset(asset: Omit<FixedAsset, "id">, creditAccount: string) {
  updateDB((db) => {
    const l = db.ledger;
    const fa: FixedAsset = { ...asset, id: newId("fa") };
    const e = createEntry(
      l.journals,
      {
        date: fa.acquisitionDate,
        memo: `Acquisition of ${fa.name}`,
        source: "MANUAL",
        sourceKey: `manual:asset:${fa.id}`,
        lines: [
          { account: fa.assetAccount, debit: fa.cost, credit: 0, memo: fa.name },
          { account: creditAccount, debit: 0, credit: fa.cost, memo: fa.name },
        ],
      },
      l.accounts,
      l.accountingSettings,
      user(db)
    );
    return setLedger(db, { ...l, fixedAssets: [...l.fixedAssets, fa], journals: [...l.journals, e] });
  });
}

/** IAS 16.67: derecognise on disposal; gain or loss to profit or loss. */
export function disposeFixedAsset(id: string, date: string, proceedsNaira: number, cashAccount: string = ACC.BANK) {
  updateDB((db) => {
    const l = db.ledger;
    const asset = l.fixedAssets.find((a) => a.id === id);
    if (!asset) throw new Error("Asset not found.");
    if (asset.disposedOn) throw new Error("Already disposed.");
    if (date < asset.acquisitionDate) throw new Error("Disposal can’t be before acquisition.");
    const accDep = accumulatedDepreciation(asset, date.slice(0, 7));
    const proceeds = toKobo(proceedsNaira);
    const carrying = asset.cost - accDep;
    const gain = proceeds - carrying;
    const lines = [
      ...(proceeds ? [{ account: cashAccount, debit: proceeds, credit: 0 }] : []),
      ...(accDep ? [{ account: asset.accumDepAccount, debit: accDep, credit: 0 }] : []),
      { account: asset.assetAccount, debit: 0, credit: asset.cost },
      ...(gain > 0 ? [{ account: "4900", debit: 0, credit: gain, memo: "Gain on disposal" }] : []),
      ...(gain < 0 ? [{ account: ACC.OTHER_EXP, debit: -gain, credit: 0, memo: "Loss on disposal" }] : []),
    ];
    const e = createEntry(
      l.journals,
      { date, memo: `Disposal of ${asset.name}`, source: "MANUAL", sourceKey: `manual:disposal:${asset.id}`, lines },
      l.accounts,
      l.accountingSettings,
      user(db)
    );
    return setLedger(db, {
      ...l,
      journals: [...l.journals, e],
      fixedAssets: l.fixedAssets.map((a) => (a.id === id ? { ...a, disposedOn: date } : a)),
    });
  });
}
