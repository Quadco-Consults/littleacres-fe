// Double-entry ledger core: validation, posting, reversal, balances.
// Pure functions over plain data — no React, no storage — so they are easy to test.

import { addDays, format, parseISO } from "date-fns";
import { isDebitNormal } from "./chartOfAccounts";
import type { Account, AccountingSettings, JournalEntry, JournalLine, JournalSource } from "./types";

/** ₦ → kobo, rounded half away from zero. */
export function toKobo(naira: number): number {
  return Math.round((naira + Number.EPSILON * Math.sign(naira)) * 100);
}

export function fromKobo(kobo: number): number {
  return kobo / 100;
}

export function sumDebits(lines: JournalLine[]) {
  return lines.reduce((t, l) => t + l.debit, 0);
}

export function sumCredits(lines: JournalLine[]) {
  return lines.reduce((t, l) => t + l.credit, 0);
}

/** Merge lines on the same account/side and drop zero lines. Keeps entries tidy. */
export function compactLines(lines: JournalLine[]): JournalLine[] {
  const map = new Map<string, JournalLine>();
  for (const l of lines) {
    const net = l.debit - l.credit;
    if (net === 0) continue;
    const key = `${l.account}|${l.memo ?? ""}`;
    const cur = map.get(key) ?? { account: l.account, debit: 0, credit: 0, memo: l.memo };
    const n = cur.debit - cur.credit + net;
    map.set(key, { ...cur, debit: Math.max(0, n), credit: Math.max(0, -n) });
  }
  return [...map.values()].filter((l) => l.debit !== 0 || l.credit !== 0);
}

export interface EntryDraft {
  date: string;
  memo: string;
  source: JournalSource;
  lines: JournalLine[];
  sourceKey?: string;
  basis?: string;
  reference?: string;
  reversalOf?: string;
}

export function isLocked(date: string, settings: Pick<AccountingSettings, "lockedThrough">) {
  return !!settings.lockedThrough && date <= settings.lockedThrough;
}

/** First date that can still be posted to. */
export function firstOpenDate(settings: Pick<AccountingSettings, "lockedThrough">) {
  return settings.lockedThrough ? format(addDays(parseISO(settings.lockedThrough), 1), "yyyy-MM-dd") : "0000-01-01";
}

/** Returns human-readable problems; empty array = valid. */
export function validateEntry(draft: EntryDraft, accounts: Account[], settings: Pick<AccountingSettings, "lockedThrough">): string[] {
  const errors: string[] = [];
  const byCode = new Map(accounts.map((a) => [a.code, a]));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) errors.push("Enter a valid date.");
  if (isLocked(draft.date, settings)) errors.push(`The period up to ${settings.lockedThrough} is locked. Post in an open period.`);
  if (!draft.memo.trim()) errors.push("Add a description.");
  if (draft.lines.length < 2) errors.push("A journal needs at least two lines.");
  draft.lines.forEach((l, i) => {
    const acc = byCode.get(l.account);
    if (!acc) errors.push(`Line ${i + 1}: choose an account.`);
    else if (!acc.active) errors.push(`Line ${i + 1}: ${acc.code} ${acc.name} is inactive.`);
    if (!Number.isInteger(l.debit) || !Number.isInteger(l.credit) || l.debit < 0 || l.credit < 0)
      errors.push(`Line ${i + 1}: amounts must be positive.`);
    if (l.debit > 0 && l.credit > 0) errors.push(`Line ${i + 1}: use either a debit or a credit, not both.`);
    if (l.debit === 0 && l.credit === 0) errors.push(`Line ${i + 1}: enter an amount.`);
  });
  const dr = sumDebits(draft.lines);
  const cr = sumCredits(draft.lines);
  if (dr !== cr) errors.push(`Debits (${(dr / 100).toFixed(2)}) and credits (${(cr / 100).toFixed(2)}) must be equal.`);
  if (dr === 0) errors.push("The journal has no value.");
  return errors;
}

export function nextJournalNumber(journals: JournalEntry[], date: string): string {
  const year = date.slice(0, 4);
  const prefix = `JV-${year}-`;
  let max = 0;
  for (const j of journals) {
    if (j.number.startsWith(prefix)) max = Math.max(max, Number(j.number.slice(prefix.length)) || 0);
  }
  return `${prefix}${String(max + 1).padStart(6, "0")}`;
}

let idCounter = 0;
function journalId() {
  idCounter = (idCounter + 1) % 1e6;
  return `je-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Create a posted entry. Throws if invalid — callers validate first for user-facing messages. */
export function createEntry(
  journals: JournalEntry[],
  draft: EntryDraft,
  accounts: Account[],
  settings: Pick<AccountingSettings, "lockedThrough">,
  createdBy: string,
  createdAt = new Date()
): JournalEntry {
  const lines = draft.source === "MANUAL" ? draft.lines : compactLines(draft.lines);
  const errors = validateEntry({ ...draft, lines }, accounts, settings);
  if (errors.length) throw new Error(errors.join(" "));
  return {
    id: journalId(),
    number: nextJournalNumber(journals, draft.date),
    date: draft.date,
    memo: draft.memo.trim(),
    source: draft.source,
    sourceKey: draft.sourceKey,
    basis: draft.basis,
    reference: draft.reference,
    reversalOf: draft.reversalOf,
    lines,
    createdBy,
    createdAt,
  };
}

/**
 * Reverse a posted entry (posted entries are never edited or deleted).
 * Dated on the original date, or the first open date if that period is locked.
 */
export function reverseEntry(
  journals: JournalEntry[],
  original: JournalEntry,
  accounts: Account[],
  settings: Pick<AccountingSettings, "lockedThrough">,
  createdBy: string,
  reason: string,
  date?: string
): { journals: JournalEntry[]; reversal: JournalEntry } {
  if (original.reversedBy) throw new Error(`${original.number} has already been reversed.`);
  if (original.reversalOf) throw new Error("A reversing entry can’t itself be reversed — post a new journal instead.");
  let when = date ?? original.date;
  if (isLocked(when, settings)) when = firstOpenDate(settings);
  const reversal = createEntry(
    journals,
    {
      date: when,
      memo: `Reversal of ${original.number}: ${reason}`,
      source: "REVERSAL",
      sourceKey: original.sourceKey,
      reversalOf: original.id,
      lines: original.lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit })),
    },
    // Reversals must go through even if an account was later deactivated.
    accounts.map((a) => ({ ...a, active: true })),
    settings,
    createdBy
  );
  return {
    reversal,
    journals: [...journals.map((j) => (j.id === original.id ? { ...j, reversedBy: reversal.id } : j)), reversal],
  };
}

// ------------------------------------------------------------------ balances

export interface Movement {
  debit: number;
  credit: number;
}

/** Debit/credit totals per account for entries dated within [from, to] (inclusive, yyyy-MM-dd). */
export function movements(journals: JournalEntry[], opts: { from?: string; to?: string } = {}): Map<string, Movement> {
  const out = new Map<string, Movement>();
  for (const j of journals) {
    if (opts.from && j.date < opts.from) continue;
    if (opts.to && j.date > opts.to) continue;
    for (const l of j.lines) {
      const m = out.get(l.account) ?? { debit: 0, credit: 0 };
      m.debit += l.debit;
      m.credit += l.credit;
      out.set(l.account, m);
    }
  }
  return out;
}

/** Balance in the account's natural direction (positive = normal). */
export function naturalBalance(account: Pick<Account, "class" | "contra">, m: Movement | undefined): number {
  if (!m) return 0;
  return isDebitNormal(account) ? m.debit - m.credit : m.credit - m.debit;
}

/** Net debit balance (debit − credit), the sign convention used by trial balances. */
export function debitBalance(m: Movement | undefined): number {
  return m ? m.debit - m.credit : 0;
}

export interface LedgerRow {
  entry: JournalEntry;
  line: JournalLine;
  /** running balance in natural direction, kobo */
  balance: number;
}

/** General ledger for one account, with opening balance and running balance. */
export function accountLedger(
  journals: JournalEntry[],
  account: Account,
  opts: { from?: string; to?: string } = {}
): { opening: number; rows: LedgerRow[]; closing: number } {
  const sorted = [...journals].sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  let balance = 0;
  let opening = 0;
  const rows: LedgerRow[] = [];
  const sign = isDebitNormal(account) ? 1 : -1;
  for (const entry of sorted) {
    if (opts.to && entry.date > opts.to) break;
    for (const line of entry.lines) {
      if (line.account !== account.code) continue;
      balance += sign * (line.debit - line.credit);
      if (opts.from && entry.date < opts.from) opening = balance;
      else rows.push({ entry, line, balance });
    }
  }
  return { opening, rows, closing: balance };
}
