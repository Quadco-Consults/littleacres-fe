// View models for the IFRS financial statements. Each builder turns the
// engine's report objects (lib/accounting/reports.ts) into a flat list of rows
// that one renderer and one CSV exporter share, so what is printed, shown and
// exported is always the same thing. All amounts are kobo.

import { addDays, format, parseISO } from "date-fns";
import { CLASS_LABELS, LINE_LABELS } from "@/lib/accounting/chartOfAccounts";
import {
  CASH_FLOW_LABELS,
  cashFlows,
  changesInEquity,
  financialPosition,
  profitOrLoss,
  trialBalance,
  type CashFlowGroup,
  type ChangesInEquity,
  type EquityMovement,
  type FinancialPosition,
  type Period,
  type ProfitOrLoss,
  type Section,
} from "@/lib/accounting/reports";
import type { Account, AccountClass, JournalEntry } from "@/lib/accounting/types";
import { formatDate } from "@/lib/format";

export type StatementKey = "pl" | "fp" | "cf" | "soce" | "tb";

export const STATEMENT_TABS: { key: StatementKey; label: string; short: string }[] = [
  { key: "pl", label: "Profit or loss & OCI", short: "P&L" },
  { key: "fp", label: "Financial position", short: "Position" },
  { key: "cf", label: "Cash flows", short: "Cash flows" },
  { key: "soce", label: "Changes in equity", short: "Equity" },
  { key: "tb", label: "Trial balance", short: "TB" },
];

export function isStatementKey(v: string | null): v is StatementKey {
  return !!v && STATEMENT_TABS.some((t) => t.key === v);
}

/** A value per column; null = not applicable (rendered blank). */
export type Values = (number | null)[];

export interface DrillRow {
  /** Account code; absent for computed rows (e.g. unclosed profit). */
  code?: string;
  label: string;
  values: Values;
}

export type Row =
  | { kind: "heading"; id: string; label: string; level: 1 | 2 }
  | {
      kind: "line";
      id: string;
      label: string;
      values: Values;
      /** Accounts behind the line (expandable). */
      drill?: DrillRow[];
      /** Direct link for the whole row (trial balance). */
      href?: string;
      /** Footnote marker shown after the label. */
      mark?: string;
      indent?: boolean;
    }
  | { kind: "subtotal" | "total"; id: string; label: string; values: Values };

export interface Column {
  top: string;
  bottom: string;
}

export interface Check {
  ok: boolean;
  okLabel: string;
  failTitle: string;
  failDetail: string;
}

export interface StatementModel {
  key: StatementKey;
  title: string;
  /** "for the period 01-Jul-2026 to 07-Dec-2026" / "as at 07-Dec-2026" */
  wording: string;
  columns: Column[];
  rows: Row[];
  footnotes: { mark: string; text: string }[];
  checks: Check[];
}

export interface StatementInput {
  accounts: Account[];
  journals: JournalEntry[];
  period: Period;
  /** null when comparatives are hidden */
  comparative: Period | null;
}

// ---------------------------------------------------------------- helpers

export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const dayBefore = (date: string) => iso(addDays(parseISO(date), -1));

const periodWords = (p: Period) => `for the period ${formatDate(p.from)} to ${formatDate(p.to)}`;
const periodColumn = (p: Period, top?: string): Column => ({ top: top ?? `${formatDate(p.from)} to`, bottom: formatDate(p.to) });
const asAtColumn = (date: string): Column => ({ top: "As at", bottom: formatDate(date) });

/** Merge the same statement line from current/comparative into one row with an account drill-down. */
function sectionLine(id: string, sections: Section[], sign: 1 | -1 = 1, extra?: (i: number) => DrillRow | null): Row {
  const codes = new Map<string, DrillRow>();
  sections.forEach((s, i) => {
    for (const r of s.rows) {
      const cur = codes.get(r.account.code) ?? {
        code: r.account.code,
        label: `${r.account.code} · ${r.account.name}`,
        values: sections.map(() => 0),
      };
      cur.values[i] = sign * r.amount;
      codes.set(r.account.code, cur);
    }
  });
  const drill = [...codes.values()].sort((a, b) => (a.code ?? "").localeCompare(b.code ?? ""));
  if (extra) {
    const extras = sections.map((_, i) => extra(i));
    const first = extras.find(Boolean);
    if (first && extras.some((e) => e && e.values.some((v) => v))) {
      drill.push({ label: first.label, values: extras.map((e, i) => e?.values[i] ?? 0) });
    }
  }
  return {
    kind: "line",
    id,
    label: sections[0]?.label ?? LINE_LABELS[sections[0]!.key],
    values: sections.map((s) => sign * s.total),
    drill: drill.length ? drill : undefined,
  };
}

const sub = (kind: "subtotal" | "total", id: string, label: string, values: Values): Row => ({ kind, id, label, values });
const head = (id: string, label: string, level: 1 | 2 = 1): Row => ({ kind: "heading", id, label, level });

// -------------------------------------------------------------------- P&L

export const FV_NOTE =
  "Gain or loss arising on the remeasurement of livestock and flocks to fair value less costs to sell at each reporting date (IAS 41.26). It reflects biological transformation (growth, births, mortality, ageing into lay) and changes in market prices. It is non-cash and is presented separately from revenue so that the margin earned on produce sales stays visible.";

export function buildProfitOrLoss(input: StatementInput): { model: StatementModel; reports: ProfitOrLoss[] } {
  const periods = [input.period, ...(input.comparative ? [input.comparative] : [])];
  const reports = periods.map((p) => profitOrLoss(input.accounts, input.journals, p));
  const v = (f: (r: ProfitOrLoss) => number): Values => reports.map(f);
  const rows: Row[] = [
    sectionLine("revenue", reports.map((r) => r.revenue)),
    sectionLine("cos", reports.map((r) => r.costOfSales), -1),
    sub("subtotal", "gp", "Gross profit", v((r) => r.grossProfit)),
    { ...(sectionLine("fv", reports.map((r) => r.fairValue)) as Extract<Row, { kind: "line" }>), mark: "a" },
    sectionLine("oi", reports.map((r) => r.otherIncome)),
    sectionLine("opex", reports.map((r) => r.operatingExpenses), -1),
    sectionLine("impairment", reports.map((r) => r.impairment), -1),
    sub("subtotal", "op", "Operating profit", v((r) => r.operatingProfit)),
    sectionLine("finance", reports.map((r) => r.financeCosts), -1),
    sub("subtotal", "pbt", "Profit before tax", v((r) => r.profitBeforeTax)),
    sectionLine("tax", reports.map((r) => r.incomeTax), -1),
    sub("total", "profit", "Profit for the period", v((r) => r.profit)),
    head("oci", "Other comprehensive income"),
    { kind: "line", id: "oci-nr", label: "Items that will not be reclassified to profit or loss", values: v((r) => r.otherComprehensiveIncome), indent: true },
    { kind: "line", id: "oci-r", label: "Items that may be reclassified to profit or loss", values: v(() => 0), indent: true },
    sub("subtotal", "oci-total", "Other comprehensive income for the period, net of tax", v((r) => r.otherComprehensiveIncome)),
    sub("total", "tci", "Total comprehensive income for the period", v((r) => r.totalComprehensiveIncome)),
  ];
  return {
    reports,
    model: {
      key: "pl",
      title: "Statement of profit or loss and other comprehensive income",
      wording: periodWords(input.period),
      columns: periods.map((p) => periodColumn(p)),
      rows,
      footnotes: [
        { mark: "a", text: FV_NOTE },
        {
          mark: "",
          text: "Expenses are presented by function (cost of sales) and by nature (operating expenses). The farm has no items of other comprehensive income.",
        },
      ],
      checks: [],
    },
  };
}

// --------------------------------------------------------- financial position

export function buildFinancialPosition(input: StatementInput): { model: StatementModel; reports: FinancialPosition[] } {
  const dates = [input.period.to, ...(input.comparative ? [dayBefore(input.period.from)] : [])];
  const reports = dates.map((d) => financialPosition(input.accounts, input.journals, d));
  const v = (f: (r: FinancialPosition) => number): Values => reports.map(f);
  const lines = (prefix: string, pick: (r: FinancialPosition) => Section[]) =>
    pick(reports[0]!).map((_, i) => sectionLine(`${prefix}-${i}`, reports.map((r) => pick(r)[i]!)));

  const equityRows = reports[0]!.equity.map((_, i) =>
    sectionLine(
      `eq-${i}`,
      reports.map((r) => r.equity[i]!),
      1,
      i === 1
        ? (ri) => {
            const s = reports[ri]!.equity[1]!;
            const fromAccounts = s.rows.reduce((t, r) => t + r.amount, 0);
            return { label: "Profit/(loss) accumulated to date (not yet closed to retained earnings)", values: reports.map((_, k) => (k === ri ? s.total - fromAccounts : 0)) };
          }
        : undefined
    )
  );

  const rows: Row[] = [
    head("assets", "Assets"),
    head("nca", "Non-current assets", 2),
    ...lines("nca", (r) => r.nonCurrentAssets),
    sub("subtotal", "tnca", "Total non-current assets", v((r) => r.totalNonCurrentAssets)),
    head("ca", "Current assets", 2),
    ...lines("ca", (r) => r.currentAssets),
    sub("subtotal", "tca", "Total current assets", v((r) => r.totalCurrentAssets)),
    sub("total", "ta", "Total assets", v((r) => r.totalAssets)),
    head("eql", "Equity and liabilities"),
    head("eq", "Equity", 2),
    ...equityRows,
    sub("subtotal", "te", "Total equity", v((r) => r.totalEquity)),
    head("ncl", "Non-current liabilities", 2),
    ...lines("ncl", (r) => r.nonCurrentLiabilities),
    sub("subtotal", "tncl", "Total non-current liabilities", v((r) => r.totalNonCurrentLiabilities)),
    head("cl", "Current liabilities", 2),
    ...lines("cl", (r) => r.currentLiabilities),
    sub("subtotal", "tcl", "Total current liabilities", v((r) => r.totalCurrentLiabilities)),
    sub("subtotal", "tl", "Total liabilities", v((r) => r.totalLiabilities)),
    sub("total", "tel", "Total equity and liabilities", v((r) => r.totalEquityAndLiabilities)),
  ];

  const checks: Check[] = reports.map((r) => {
    const diff = r.totalAssets - r.totalEquityAndLiabilities;
    return {
      ok: r.balanced,
      okLabel: "Balances",
      failTitle: `Statement does not balance as at ${formatDate(r.asOf)}`,
      failDetail: `Total assets differ from total equity and liabilities by ${diff / 100 >= 0 ? "" : "-"}₦${Math.abs(diff / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}. Check the trial balance and any journals posted directly to retained earnings.`,
    };
  });

  return {
    reports,
    model: {
      key: "fp",
      title: "Statement of financial position",
      wording: `as at ${formatDate(input.period.to)}`,
      columns: dates.map(asAtColumn),
      rows,
      footnotes: [
        {
          mark: "",
          text: "Biological assets are measured at fair value less costs to sell (IAS 41). Accumulated depreciation and the expected credit loss allowance are deducted within the lines they relate to — expand a line to see them.",
        },
        ...(input.comparative
          ? [{ mark: "", text: `Comparative figures are as at ${formatDate(dates[1]!)}, the day before the start of the reporting period (IAS 1.38).` }]
          : []),
      ],
      checks: checks.slice(0, 1).concat(checks.slice(1).filter((c) => !c.ok)),
    },
  };
}

// --------------------------------------------------------------- cash flows

const CF_SECTIONS: { id: string; heading: string; groups: CashFlowGroup[]; total: string; key: "operating" | "investing" | "financing" }[] = [
  {
    id: "op",
    heading: "Cash flows from operating activities",
    groups: ["receiptsFromCustomers", "paymentsToSuppliers", "paymentsToEmployees", "taxesPaid", "otherOperating"],
    total: "Net cash from operating activities",
    key: "operating",
  },
  {
    id: "inv",
    heading: "Cash flows from investing activities",
    groups: ["ppe", "biological", "otherInvesting"],
    total: "Net cash used in investing activities",
    key: "investing",
  },
  {
    id: "fin",
    heading: "Cash flows from financing activities",
    groups: ["borrowings", "equity", "interest", "otherFinancing"],
    total: "Net cash from financing activities",
    key: "financing",
  },
];

export function buildCashFlows(input: StatementInput): StatementModel {
  const periods = [input.period, ...(input.comparative ? [input.comparative] : [])];
  const reports = periods.map((p) => cashFlows(input.accounts, input.journals, p));
  const rows: Row[] = [];
  for (const s of CF_SECTIONS) {
    rows.push(head(s.id, s.heading));
    for (const g of s.groups) {
      const values = reports.map((r) => r.groups[g]);
      const essential = g === "receiptsFromCustomers" || g === "paymentsToSuppliers";
      if (!essential && values.every((x) => x === 0)) continue;
      rows.push({ kind: "line", id: `${s.id}-${g}`, label: CASH_FLOW_LABELS[g], values, indent: true });
    }
    rows.push(sub("subtotal", `${s.id}-total`, s.total, reports.map((r) => r[s.key])));
  }
  rows.push(
    sub("total", "net", "Net increase/(decrease) in cash and cash equivalents", reports.map((r) => r.netChange)),
    { kind: "line", id: "opening", label: "Cash and cash equivalents at beginning of period", values: reports.map((r) => r.opening) },
    sub("total", "closing", "Cash and cash equivalents at end of period", reports.map((r) => r.closing))
  );
  const checks: Check[] = reports
    .map((r, i) => ({
      ok: r.reconciles,
      okLabel: "Reconciles to cash",
      failTitle: `Cash does not reconcile for ${i === 0 ? "the period" : "the comparative period"}`,
      failDetail: `Opening cash plus net change (${(r.opening + r.netChange) / 100}) differs from closing cash (${r.closing / 100}). A journal may move cash between a cash account and a non-existent account.`,
    }))
    .filter((c, i) => i === 0 || !c.ok);
  return {
    key: "cf",
    title: "Statement of cash flows",
    wording: periodWords(input.period),
    columns: periods.map((p) => periodColumn(p)),
    rows,
    footnotes: [
      {
        mark: "",
        text: "Prepared using the direct method (IAS 7.18(a)). Cash and cash equivalents comprise cash on hand, the bank current account and POS/mobile-money balances in clearing. Interest paid is classified as a financing activity.",
      },
    ],
    checks,
  };
}

// --------------------------------------------------------- changes in equity

const SOCE_COLUMNS: Column[] = [
  { top: "Share", bottom: "capital" },
  { top: "Retained", bottom: "earnings" },
  { top: "Total", bottom: "equity" },
];

function soceBlock(c: ChangesInEquity, prefix: string): Row[] {
  const vals = (m: EquityMovement): Values => [m.shareCapital, m.retainedEarnings, m.total];
  const tci: EquityMovement = {
    shareCapital: c.profit.shareCapital + c.otherComprehensiveIncome.shareCapital,
    retainedEarnings: c.profit.retainedEarnings + c.otherComprehensiveIncome.retainedEarnings,
    total: c.profit.total + c.otherComprehensiveIncome.total,
  };
  return [
    sub("subtotal", `${prefix}-open`, `Balance at ${formatDate(c.period.from)}`, vals(c.opening)),
    { kind: "line", id: `${prefix}-profit`, label: "Profit for the period", values: vals(c.profit), indent: true },
    { kind: "line", id: `${prefix}-oci`, label: "Other comprehensive income", values: vals(c.otherComprehensiveIncome), indent: true },
    sub("subtotal", `${prefix}-tci`, "Total comprehensive income for the period", vals(tci)),
    { kind: "line", id: `${prefix}-shares`, label: "Shares issued / capital introduced", values: vals(c.sharesIssued), indent: true },
    { kind: "line", id: `${prefix}-div`, label: "Dividends and owner drawings", values: vals(c.dividends), indent: true },
    { kind: "line", id: `${prefix}-other`, label: "Other movements", values: vals(c.otherMovements), indent: true },
    sub("total", `${prefix}-close`, `Balance at ${formatDate(c.period.to)}`, vals(c.closing)),
  ];
}

export function buildChangesInEquity(input: StatementInput): StatementModel {
  const cur = changesInEquity(input.accounts, input.journals, input.period);
  const cmp = input.comparative ? changesInEquity(input.accounts, input.journals, input.comparative) : null;
  const rows: Row[] = [];
  if (cmp) {
    rows.push(head("cmp", `Comparative period: ${formatDate(cmp.period.from)} to ${formatDate(cmp.period.to)}`), ...soceBlock(cmp, "cmp"));
    rows.push(head("cur", `Current period: ${formatDate(cur.period.from)} to ${formatDate(cur.period.to)}`));
  }
  rows.push(...soceBlock(cur, "cur"));
  const moved = (c: ChangesInEquity) =>
    c.opening.total + c.profit.total + c.otherComprehensiveIncome.total + c.sharesIssued.total + c.dividends.total + c.otherMovements.total;
  const checks: Check[] = [cur, ...(cmp ? [cmp] : [])]
    .map((c, i) => {
      const diff = c.closing.total - moved(c);
      return {
        ok: diff === 0,
        okLabel: "Movements reconcile",
        failTitle: `Equity movements do not reconcile${i ? " (comparative)" : ""}`,
        failDetail: `Opening equity plus movements differs from closing equity by ₦${(diff / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}.`,
      };
    })
    .filter((c, i) => i === 0 || !c.ok);
  return {
    key: "soce",
    title: "Statement of changes in equity",
    wording: periodWords(input.period),
    columns: SOCE_COLUMNS,
    rows,
    footnotes: [
      {
        mark: "",
        text: "Retained earnings include other reserves, owner drawings and profit not yet closed to retained earnings. Other movements are journals posted directly to retained earnings (for example prior-period corrections under IAS 8).",
      },
    ],
    checks,
  };
}

// ------------------------------------------------------------ trial balance

export function buildTrialBalance(input: StatementInput): StatementModel {
  const tb = trialBalance(input.accounts, input.journals, input.period.to);
  const rows: Row[] = [];
  const order: AccountClass[] = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];
  for (const cls of order) {
    const rs = tb.rows.filter((r) => r.account.class === cls);
    if (!rs.length) continue;
    rows.push(head(`tb-${cls}`, CLASS_LABELS[cls], 2));
    for (const r of rs) {
      rows.push({
        kind: "line",
        id: `tb-${r.account.code}`,
        label: `${r.account.code} · ${r.account.name}`,
        values: [r.debit || 0, r.credit || 0],
        href: `/accounting/accounts/${r.account.code}`,
        indent: true,
      });
    }
  }
  rows.push(sub("total", "tb-total", "Totals", [tb.debit, tb.credit]));
  const diff = tb.debit - tb.credit;
  return {
    key: "tb",
    title: "Trial balance",
    wording: `as at ${formatDate(input.period.to)}`,
    columns: [
      { top: "Debit", bottom: "₦" },
      { top: "Credit", bottom: "₦" },
    ],
    rows,
    footnotes: [
      {
        mark: "",
        text: "Balances of every account with activity up to the reporting date, before closing entries. Income and expense accounts show cumulative balances since the ledger start. Comparatives are not presented for the trial balance.",
      },
    ],
    checks: [
      {
        ok: tb.balanced,
        okLabel: "Debits equal credits",
        failTitle: "Trial balance does not balance",
        failDetail: `Debits exceed credits by ₦${(diff / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}.`,
      },
    ],
  };
}

export function buildStatement(key: StatementKey, input: StatementInput): StatementModel {
  switch (key) {
    case "pl":
      return buildProfitOrLoss(input).model;
    case "fp":
      return buildFinancialPosition(input).model;
    case "cf":
      return buildCashFlows(input);
    case "soce":
      return buildChangesInEquity(input);
    case "tb":
      return buildTrialBalance(input);
  }
}
