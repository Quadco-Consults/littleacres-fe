// IFRS financial statements built from the general ledger.
//  • Trial balance
//  • Statement of profit or loss and other comprehensive income (IAS 1, expenses by nature/function mix)
//  • Statement of financial position (IAS 1, current/non-current split)
//  • Statement of cash flows (IAS 7, direct method)
//  • Statement of changes in equity (IAS 1)
// All amounts are kobo.

import { addDays, addMonths, endOfMonth, format, parseISO, startOfMonth, subDays } from "date-fns";
import { LINE_LABELS } from "./chartOfAccounts";
import { movements, debitBalance } from "./ledger";
import type { Account, JournalEntry, StatementLine } from "./types";

export interface Period {
  from: string;
  to: string;
  label: string;
}

const iso = (d: Date) => format(d, "yyyy-MM-dd");

export function fiscalYearStart(date: string, startMonth: number): string {
  const d = parseISO(date);
  const year = d.getMonth() + 1 >= startMonth ? d.getFullYear() : d.getFullYear() - 1;
  return iso(new Date(year, startMonth - 1, 1));
}

export function periodPresets(today: string, fyStartMonth: number): Record<string, Period> {
  const t = parseISO(today);
  const fyStart = fiscalYearStart(today, fyStartMonth);
  const prevFyStart = iso(addMonths(parseISO(fyStart), -12));
  const qStart = startOfMonth(addMonths(t, -((t.getMonth() - (fyStartMonth - 1) + 12) % 3)));
  return {
    thisMonth: { from: iso(startOfMonth(t)), to: today, label: format(t, "MMMM yyyy") },
    lastMonth: {
      from: iso(startOfMonth(addMonths(t, -1))),
      to: iso(endOfMonth(addMonths(t, -1))),
      label: format(addMonths(t, -1), "MMMM yyyy"),
    },
    thisQuarter: { from: iso(qStart), to: today, label: `Quarter to date` },
    ytd: { from: fyStart, to: today, label: `Year to date (FY from ${format(parseISO(fyStart), "MMM yyyy")})` },
    lastYear: {
      from: prevFyStart,
      to: iso(subDays(parseISO(fyStart), 1)),
      label: `Financial year ended ${format(subDays(parseISO(fyStart), 1), "dd MMM yyyy")}`,
    },
  };
}

/**
 * Comparative period (IAS 1.38): a whole month compares with the previous
 * month; any other period (year to date, quarter to date, custom) compares
 * with the same dates one year earlier.
 */
export function previousPeriod(p: Period): Period {
  const from = parseISO(p.from);
  const isWholeMonth = p.from.endsWith("-01") && iso(endOfMonth(from)) === p.to;
  if (isWholeMonth) {
    const m = addMonths(from, -1);
    return { from: iso(m), to: iso(endOfMonth(m)), label: format(m, "MMMM yyyy") };
  }
  const prevFrom = addMonths(from, -12);
  const prevTo = addMonths(parseISO(p.to), -12);
  return { from: iso(prevFrom), to: iso(prevTo), label: `${format(prevFrom, "dd MMM yyyy")} – ${format(prevTo, "dd MMM yyyy")}` };
}

// ------------------------------------------------------------- trial balance

export interface TBRow {
  account: Account;
  debit: number;
  credit: number;
}

export function trialBalance(accounts: Account[], journals: JournalEntry[], asOf: string) {
  const m = movements(journals, { to: asOf });
  const rows: TBRow[] = [];
  for (const a of accounts) {
    const bal = debitBalance(m.get(a.code));
    if (!bal) continue;
    rows.push({ account: a, debit: Math.max(0, bal), credit: Math.max(0, -bal) });
  }
  const debit = rows.reduce((t, r) => t + r.debit, 0);
  const credit = rows.reduce((t, r) => t + r.credit, 0);
  return { rows, debit, credit, balanced: debit === credit };
}

// --------------------------------------------------------------- P&L / OCI

export interface StatementRow {
  account: Account;
  amount: number;
}

export interface Section {
  key: StatementLine;
  label: string;
  rows: StatementRow[];
  total: number;
}

function section(accounts: Account[], m: ReturnType<typeof movements>, line: StatementLine, sign: 1 | -1): Section {
  const rows = accounts
    .filter((a) => a.line === line)
    .map((a) => ({ account: a, amount: sign * debitBalance(m.get(a.code)) }))
    .filter((r) => r.amount !== 0);
  return { key: line, label: LINE_LABELS[line], rows, total: rows.reduce((t, r) => t + r.amount, 0) };
}

export interface ProfitOrLoss {
  period: Period;
  revenue: Section;
  costOfSales: Section;
  grossProfit: number;
  fairValue: Section;
  otherIncome: Section;
  operatingExpenses: Section;
  impairment: Section;
  operatingProfit: number;
  financeCosts: Section;
  profitBeforeTax: number;
  incomeTax: Section;
  profit: number;
  otherComprehensiveIncome: number;
  totalComprehensiveIncome: number;
}

export function profitOrLoss(accounts: Account[], journals: JournalEntry[], period: Period): ProfitOrLoss {
  const m = movements(journals, { from: period.from, to: period.to });
  // income: credit − debit; expenses: debit − credit
  const revenue = section(accounts, m, "REVENUE", -1);
  const costOfSales = section(accounts, m, "COST_OF_SALES", 1);
  const fairValue = section(accounts, m, "FV_BIO", -1);
  const otherIncome = section(accounts, m, "OTHER_INCOME", -1);
  const operatingExpenses = section(accounts, m, "OPERATING_EXPENSES", 1);
  const impairment = section(accounts, m, "IMPAIRMENT", 1);
  const financeCosts = section(accounts, m, "FINANCE_COSTS", 1);
  const incomeTax = section(accounts, m, "INCOME_TAX", 1);
  const grossProfit = revenue.total - costOfSales.total;
  const operatingProfit = grossProfit + fairValue.total + otherIncome.total - operatingExpenses.total - impairment.total;
  const profitBeforeTax = operatingProfit - financeCosts.total;
  const profit = profitBeforeTax - incomeTax.total;
  return {
    period,
    revenue,
    costOfSales,
    grossProfit,
    fairValue,
    otherIncome,
    operatingExpenses,
    impairment,
    operatingProfit,
    financeCosts,
    profitBeforeTax,
    incomeTax,
    profit,
    otherComprehensiveIncome: 0,
    totalComprehensiveIncome: profit,
  };
}

/** Cumulative profit from the start of the ledger to a date (retained earnings without closing entries). */
function cumulativeProfit(accounts: Account[], journals: JournalEntry[], asOf: string) {
  const m = movements(journals, { to: asOf });
  return accounts
    .filter((a) => a.class === "INCOME" || a.class === "EXPENSE")
    .reduce((t, a) => t - debitBalance(m.get(a.code)), 0);
}

// ------------------------------------------------------- financial position

export interface FinancialPosition {
  asOf: string;
  nonCurrentAssets: Section[];
  currentAssets: Section[];
  totalNonCurrentAssets: number;
  totalCurrentAssets: number;
  totalAssets: number;
  equity: Section[];
  totalEquity: number;
  nonCurrentLiabilities: Section[];
  currentLiabilities: Section[];
  totalNonCurrentLiabilities: number;
  totalCurrentLiabilities: number;
  totalLiabilities: number;
  totalEquityAndLiabilities: number;
  balanced: boolean;
}

export function financialPosition(accounts: Account[], journals: JournalEntry[], asOf: string): FinancialPosition {
  const m = movements(journals, { to: asOf });
  const assets = (line: StatementLine) => section(accounts, m, line, 1);
  const claims = (line: StatementLine) => section(accounts, m, line, -1);

  const nonCurrentAssets = (["PPE", "BIO_NON_CURRENT"] as const).map(assets);
  const currentAssets = (["BIO_CURRENT", "INVENTORIES", "RECEIVABLES", "OTHER_CURRENT_ASSETS", "CASH"] as const).map(assets);

  const retained = claims("RETAINED_EARNINGS");
  const profitToDate = cumulativeProfit(accounts, journals, asOf);
  const retainedWithProfit: Section = { ...retained, total: retained.total + profitToDate };
  const equity = [claims("SHARE_CAPITAL"), retainedWithProfit, claims("OTHER_RESERVES")];

  const nonCurrentLiabilities = [claims("BORROWINGS_NON_CURRENT")];
  const currentLiabilities = (["PAYABLES", "TAX_LIABILITIES", "CONTRACT_LIABILITIES", "BORROWINGS_CURRENT"] as const).map(claims);

  const sum = (s: Section[]) => s.reduce((t, x) => t + x.total, 0);
  const totalNonCurrentAssets = sum(nonCurrentAssets);
  const totalCurrentAssets = sum(currentAssets);
  const totalAssets = totalNonCurrentAssets + totalCurrentAssets;
  const totalEquity = sum(equity);
  const totalNonCurrentLiabilities = sum(nonCurrentLiabilities);
  const totalCurrentLiabilities = sum(currentLiabilities);
  const totalLiabilities = totalNonCurrentLiabilities + totalCurrentLiabilities;
  return {
    asOf,
    nonCurrentAssets,
    currentAssets,
    totalNonCurrentAssets,
    totalCurrentAssets,
    totalAssets,
    equity,
    totalEquity,
    nonCurrentLiabilities,
    currentLiabilities,
    totalNonCurrentLiabilities,
    totalCurrentLiabilities,
    totalLiabilities,
    totalEquityAndLiabilities: totalEquity + totalLiabilities,
    balanced: totalAssets === totalEquity + totalLiabilities,
  };
}

/**
 * Opening balances are a position, not a flow. When a period starts on or
 * before the opening-balance journal, treat that journal as dated the day
 * before the period so it lands in the opening figures.
 */
function openingBeforePeriod(journals: JournalEntry[], from: string): JournalEntry[] {
  const dayBefore = iso(subDays(parseISO(from), 1));
  return journals.map((j) => (j.source === "OPENING" && j.date >= from ? { ...j, date: dayBefore } : j));
}

// --------------------------------------------------------------- cash flows

export type CashFlowGroup =
  | "receiptsFromCustomers"
  | "paymentsToSuppliers"
  | "paymentsToEmployees"
  | "taxesPaid"
  | "otherOperating"
  | "ppe"
  | "biological"
  | "otherInvesting"
  | "borrowings"
  | "equity"
  | "interest"
  | "otherFinancing";

export const CASH_FLOW_LABELS: Record<CashFlowGroup, string> = {
  receiptsFromCustomers: "Cash receipts from customers",
  paymentsToSuppliers: "Cash paid to suppliers for feed, medicine and farm inputs",
  paymentsToEmployees: "Cash paid to and on behalf of employees",
  taxesPaid: "Taxes paid",
  otherOperating: "Other operating cash flows",
  ppe: "Purchase of property, plant and equipment",
  biological: "Purchase of breeding livestock and laying flocks",
  otherInvesting: "Other investing cash flows",
  borrowings: "Proceeds from / (repayment of) borrowings",
  equity: "Capital introduced / (dividends and drawings)",
  interest: "Interest paid",
  otherFinancing: "Other financing cash flows",
};

const EMPLOYEE_ACCOUNTS = new Set(["6100", "6110", "5140", "2220"]);

function groupFor(a: Account): { activity: "OPERATING" | "INVESTING" | "FINANCING"; group: CashFlowGroup } {
  if (EMPLOYEE_ACCOUNTS.has(a.code)) return { activity: "OPERATING", group: "paymentsToEmployees" };
  switch (a.line) {
    case "REVENUE":
    case "RECEIVABLES":
    case "CONTRACT_LIABILITIES":
      return { activity: "OPERATING", group: "receiptsFromCustomers" };
    case "TAX_LIABILITIES":
    case "INCOME_TAX":
      return { activity: "OPERATING", group: "taxesPaid" };
    case "PAYABLES":
    case "INVENTORIES":
    case "OTHER_CURRENT_ASSETS":
    case "COST_OF_SALES":
    case "OPERATING_EXPENSES":
    case "BIO_CURRENT":
      return { activity: "OPERATING", group: a.code === "1520" ? "taxesPaid" : "paymentsToSuppliers" };
    case "PPE":
      return { activity: "INVESTING", group: "ppe" };
    case "BIO_NON_CURRENT":
      return { activity: "INVESTING", group: "biological" };
    case "BORROWINGS_CURRENT":
    case "BORROWINGS_NON_CURRENT":
      return { activity: "FINANCING", group: "borrowings" };
    case "SHARE_CAPITAL":
    case "RETAINED_EARNINGS":
    case "OTHER_RESERVES":
      return { activity: "FINANCING", group: "equity" };
    case "FINANCE_COSTS":
      return { activity: "FINANCING", group: "interest" };
    default:
      return a.cashFlow === "INVESTING"
        ? { activity: "INVESTING", group: "otherInvesting" }
        : a.cashFlow === "FINANCING"
          ? { activity: "FINANCING", group: "otherFinancing" }
          : { activity: "OPERATING", group: "otherOperating" };
  }
}

export interface CashFlowStatement {
  period: Period;
  groups: Record<CashFlowGroup, number>;
  operating: number;
  investing: number;
  financing: number;
  netChange: number;
  opening: number;
  closing: number;
  reconciles: boolean;
}

/**
 * Direct method (IAS 7.18(a)). For every journal that touches cash, the cash
 * movement is attributed to the non-cash lines of the same journal — in a
 * balanced entry they sum exactly to the cash movement.
 */
export function cashFlows(accounts: Account[], allJournals: JournalEntry[], period: Period): CashFlowStatement {
  const journals = openingBeforePeriod(allJournals, period.from);
  const byCode = new Map(accounts.map((a) => [a.code, a]));
  const isCash = (code: string) => byCode.get(code)?.line === "CASH";
  const groups = Object.fromEntries(Object.keys(CASH_FLOW_LABELS).map((k) => [k, 0])) as Record<CashFlowGroup, number>;
  let operating = 0;
  let investing = 0;
  let financing = 0;
  for (const j of journals) {
    if (j.date < period.from || j.date > period.to) continue;
    if (!j.lines.some((l) => isCash(l.account))) continue;
    for (const l of j.lines) {
      if (isCash(l.account)) continue;
      const acc = byCode.get(l.account);
      if (!acc) continue;
      const inflow = l.credit - l.debit;
      const { activity, group } = groupFor(acc);
      groups[group] += inflow;
      if (activity === "OPERATING") operating += inflow;
      else if (activity === "INVESTING") investing += inflow;
      else financing += inflow;
    }
  }
  const cashCodes = accounts.filter((a) => a.line === "CASH").map((a) => a.code);
  const cashAt = (date: string) => {
    const m = movements(journals, { to: date });
    return cashCodes.reduce((t, c) => t + debitBalance(m.get(c)), 0);
  };
  const opening = cashAt(iso(subDays(parseISO(period.from), 1)));
  const closing = cashAt(period.to);
  const netChange = operating + investing + financing;
  return { period, groups, operating, investing, financing, netChange, opening, closing, reconciles: opening + netChange === closing };
}

// ---------------------------------------------------------- changes in equity

export interface EquityMovement {
  shareCapital: number;
  retainedEarnings: number;
  total: number;
}

export interface ChangesInEquity {
  period: Period;
  opening: EquityMovement;
  profit: EquityMovement;
  otherComprehensiveIncome: EquityMovement;
  sharesIssued: EquityMovement;
  dividends: EquityMovement;
  otherMovements: EquityMovement;
  closing: EquityMovement;
}

export function changesInEquity(accounts: Account[], allJournals: JournalEntry[], period: Period): ChangesInEquity {
  const journals = openingBeforePeriod(allJournals, period.from);
  const dayBefore = iso(addDays(parseISO(period.from), -1));
  const open = financialPosition(accounts, journals, dayBefore);
  const close = financialPosition(accounts, journals, period.to);
  const m = movements(journals, { from: period.from, to: period.to });
  const credit = (code: string) => -debitBalance(m.get(code));
  const pl = profitOrLoss(accounts, journals, period);
  const sharesIssued = credit("3100");
  const dividends = credit("3300");
  const directRetained = credit("3200");
  const mk = (sc: number, re: number): EquityMovement => ({ shareCapital: sc, retainedEarnings: re, total: sc + re });
  const openSC = open.equity[0]!.total;
  const openRE = open.equity[1]!.total + open.equity[2]!.total;
  const closeSC = close.equity[0]!.total;
  const closeRE = close.equity[1]!.total + close.equity[2]!.total;
  return {
    period,
    opening: mk(openSC, openRE),
    profit: mk(0, pl.profit),
    otherComprehensiveIncome: mk(0, 0),
    sharesIssued: mk(sharesIssued, 0),
    dividends: mk(0, dividends),
    otherMovements: mk(0, directRetained),
    closing: mk(closeSC, closeRE),
  };
}
