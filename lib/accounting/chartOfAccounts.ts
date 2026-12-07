// IFRS-aligned chart of accounts for a mixed livestock farm in Nigeria.
// Codes: 1xxx assets, 2xxx liabilities, 3xxx equity, 4xxx income, 5xxx cost of
// sales, 6xxx operating expenses, 7xxx finance costs, 8xxx tax.

import type { Account, AccountClass, CashFlowClass, StatementLine } from "./types";

type Def = [code: string, name: string, cls: AccountClass, line: StatementLine, cf: CashFlowClass, extra?: Partial<Account>];

const DEFS: Def[] = [
  // ---- Non-current assets
  ["1110", "Land", "ASSET", "PPE", "INVESTING", { system: true }],
  ["1120", "Buildings, pens & poultry houses", "ASSET", "PPE", "INVESTING", { system: true }],
  ["1130", "Farm equipment & machinery", "ASSET", "PPE", "INVESTING", { system: true }],
  ["1140", "Motor vehicles", "ASSET", "PPE", "INVESTING", { system: true }],
  ["1151", "Accumulated depreciation — buildings", "ASSET", "PPE", "INVESTING", { contra: true, system: true }],
  ["1152", "Accumulated depreciation — equipment", "ASSET", "PPE", "INVESTING", { contra: true, system: true }],
  ["1153", "Accumulated depreciation — vehicles", "ASSET", "PPE", "INVESTING", { contra: true, system: true }],
  ["1210", "Biological assets — cattle & small ruminants", "ASSET", "BIO_NON_CURRENT", "INVESTING", {
    system: true,
    description: "IAS 41: dairy and breeding animals at fair value less costs to sell",
  }],
  ["1220", "Biological assets — laying flocks", "ASSET", "BIO_NON_CURRENT", "INVESTING", {
    system: true,
    description: "IAS 41: hens in lay at fair value less costs to sell",
  }],
  // ---- Current assets
  ["1310", "Biological assets — broilers & pullets", "ASSET", "BIO_CURRENT", "OPERATING", {
    system: true,
    description: "IAS 41: consumable birds and growing pullets at fair value less costs to sell",
  }],
  ["1410", "Inventory — feed", "ASSET", "INVENTORIES", "OPERATING", { system: true, description: "IAS 2" }],
  ["1420", "Inventory — veterinary supplies", "ASSET", "INVENTORIES", "OPERATING", { system: true }],
  ["1430", "Inventory — packaging & farm supplies", "ASSET", "INVENTORIES", "OPERATING", { system: true }],
  ["1500", "Trade receivables", "ASSET", "RECEIVABLES", "OPERATING", { system: true }],
  ["1510", "Allowance for expected credit losses", "ASSET", "RECEIVABLES", "OPERATING", { contra: true, system: true, description: "IFRS 9" }],
  ["1520", "Input VAT recoverable", "ASSET", "OTHER_CURRENT_ASSETS", "OPERATING", { system: true }],
  ["1600", "Prepayments & supplier advances", "ASSET", "OTHER_CURRENT_ASSETS", "OPERATING", { system: true }],
  ["1710", "Cash on hand", "ASSET", "CASH", "CASH", { system: true }],
  ["1720", "Bank — current account", "ASSET", "CASH", "CASH", { system: true }],
  ["1730", "POS & mobile money clearing", "ASSET", "CASH", "CASH", { system: true }],
  // ---- Liabilities
  ["2100", "Trade payables", "LIABILITY", "PAYABLES", "OPERATING", { system: true }],
  ["2110", "Accrued expenses", "LIABILITY", "PAYABLES", "OPERATING"],
  ["2190", "Goods received not invoiced", "LIABILITY", "PAYABLES", "OPERATING", {
    system: true,
    description: "Stock found in the store with no purchase record. Clear against the supplier invoice.",
  }],
  ["2200", "Output VAT payable", "LIABILITY", "TAX_LIABILITIES", "OPERATING", { system: true }],
  ["2210", "PAYE payable", "LIABILITY", "TAX_LIABILITIES", "OPERATING"],
  ["2220", "Pension contributions payable", "LIABILITY", "PAYABLES", "OPERATING"],
  ["2230", "Withholding tax payable", "LIABILITY", "TAX_LIABILITIES", "OPERATING"],
  ["2240", "Income tax payable", "LIABILITY", "TAX_LIABILITIES", "OPERATING"],
  ["2300", "Contract liabilities — customer deposits", "LIABILITY", "CONTRACT_LIABILITIES", "OPERATING", {
    system: true,
    description: "IFRS 15: payments received before delivery",
  }],
  ["2400", "Borrowings — current portion", "LIABILITY", "BORROWINGS_CURRENT", "FINANCING"],
  ["2500", "Borrowings — Bank of Agriculture loan", "LIABILITY", "BORROWINGS_NON_CURRENT", "FINANCING"],
  // ---- Equity
  ["3100", "Share capital", "EQUITY", "SHARE_CAPITAL", "FINANCING", { system: true }],
  ["3200", "Retained earnings", "EQUITY", "RETAINED_EARNINGS", "FINANCING", { system: true }],
  ["3300", "Dividends / owner drawings", "EQUITY", "RETAINED_EARNINGS", "FINANCING"],
  // ---- Income
  ["4100", "Revenue — eggs", "INCOME", "REVENUE", "OPERATING", { system: true, description: "IFRS 15, at delivery" }],
  ["4110", "Revenue — live birds", "INCOME", "REVENUE", "OPERATING", { system: true }],
  ["4120", "Revenue — milk & dairy", "INCOME", "REVENUE", "OPERATING", { system: true }],
  ["4130", "Revenue — livestock sales", "INCOME", "REVENUE", "OPERATING", { system: true }],
  ["4190", "Revenue — other produce & delivery", "INCOME", "REVENUE", "OPERATING", { system: true }],
  ["4500", "Gain/(loss) from changes in fair value of biological assets", "INCOME", "FV_BIO", "OPERATING", {
    system: true,
    description: "IAS 41.26 — includes births, growth, mortality and price changes",
  }],
  ["4900", "Other income", "INCOME", "OTHER_INCOME", "OPERATING"],
  // ---- Cost of sales
  ["5100", "Feed consumed", "EXPENSE", "COST_OF_SALES", "OPERATING", { system: true }],
  ["5110", "Veterinary & medicine", "EXPENSE", "COST_OF_SALES", "OPERATING", { system: true }],
  ["5130", "Packaging & farm supplies used", "EXPENSE", "COST_OF_SALES", "OPERATING", { system: true }],
  ["5140", "Direct farm labour", "EXPENSE", "COST_OF_SALES", "OPERATING"],
  // ---- Operating expenses (by nature)
  ["6100", "Salaries & wages", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6110", "Employer pension contribution", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6200", "Power, diesel & water", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6300", "Repairs & maintenance", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6400", "Transport & logistics", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6500", "Depreciation", "EXPENSE", "OPERATING_EXPENSES", "OPERATING", { system: true, description: "IAS 16" }],
  ["6700", "Bank charges", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6800", "Professional fees", "EXPENSE", "OPERATING_EXPENSES", "OPERATING"],
  ["6900", "Other operating expenses", "EXPENSE", "OPERATING_EXPENSES", "OPERATING", { system: true }],
  ["6950", "Inventory shrinkage & write-offs", "EXPENSE", "OPERATING_EXPENSES", "OPERATING", { system: true }],
  ["6600", "Impairment loss on trade receivables", "EXPENSE", "IMPAIRMENT", "OPERATING", { system: true, description: "IFRS 9" }],
  ["7100", "Interest expense", "EXPENSE", "FINANCE_COSTS", "FINANCING"],
  ["8100", "Income tax expense", "EXPENSE", "INCOME_TAX", "OPERATING"],
];

export const DEFAULT_ACCOUNTS: Account[] = DEFS.map(([code, name, cls, line, cf, extra]) => ({
  code,
  name,
  class: cls,
  line,
  cashFlow: cf,
  active: true,
  ...extra,
})).sort((a, b) => a.code.localeCompare(b.code));

/** Account codes used by automatic posting. */
export const ACC = {
  LAND: "1110",
  BUILDINGS: "1120",
  EQUIPMENT: "1130",
  VEHICLES: "1140",
  ACCDEP_BUILDINGS: "1151",
  ACCDEP_EQUIPMENT: "1152",
  ACCDEP_VEHICLES: "1153",
  BIO_LIVESTOCK: "1210",
  BIO_LAYERS: "1220",
  BIO_BROILERS: "1310",
  INV_FEED: "1410",
  INV_VET: "1420",
  INV_SUPPLIES: "1430",
  AR: "1500",
  ECL: "1510",
  INPUT_VAT: "1520",
  PREPAYMENTS: "1600",
  CASH: "1710",
  BANK: "1720",
  POS: "1730",
  AP: "2100",
  GRNI: "2190",
  CONTRACT_LIAB: "2300",
  LOAN: "2500",
  SHARE_CAPITAL: "3100",
  RETAINED: "3200",
  REV_EGGS: "4100",
  REV_BIRDS: "4110",
  REV_MILK: "4120",
  REV_LIVESTOCK: "4130",
  REV_OTHER: "4190",
  FV_GAIN: "4500",
  FEED_EXP: "5100",
  VET_EXP: "5110",
  SUPPLIES_EXP: "5130",
  DEPRECIATION: "6500",
  ECL_EXP: "6600",
  OTHER_EXP: "6900",
  SHRINKAGE: "6950",
} as const;

/** Debit-normal classes increase with debits. Contra accounts flip. */
export function isDebitNormal(a: Pick<Account, "class" | "contra">): boolean {
  const debitNormal = a.class === "ASSET" || a.class === "EXPENSE";
  return a.contra ? !debitNormal : debitNormal;
}

export const CLASS_LABELS: Record<AccountClass, string> = {
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  EQUITY: "Equity",
  INCOME: "Income",
  EXPENSE: "Expenses",
};

export const LINE_LABELS: Record<StatementLine, string> = {
  PPE: "Property, plant and equipment",
  BIO_NON_CURRENT: "Biological assets (non-current)",
  BIO_CURRENT: "Biological assets (current)",
  INVENTORIES: "Inventories",
  RECEIVABLES: "Trade and other receivables",
  OTHER_CURRENT_ASSETS: "Prepayments and other current assets",
  CASH: "Cash and cash equivalents",
  SHARE_CAPITAL: "Share capital",
  RETAINED_EARNINGS: "Retained earnings",
  OTHER_RESERVES: "Other reserves",
  BORROWINGS_NON_CURRENT: "Borrowings (non-current)",
  PAYABLES: "Trade and other payables",
  TAX_LIABILITIES: "Current tax and VAT liabilities",
  CONTRACT_LIABILITIES: "Contract liabilities",
  BORROWINGS_CURRENT: "Borrowings (current)",
  REVENUE: "Revenue",
  COST_OF_SALES: "Cost of sales",
  FV_BIO: "Gain/(loss) from changes in fair value of biological assets",
  OTHER_INCOME: "Other income",
  OPERATING_EXPENSES: "Operating expenses",
  IMPAIRMENT: "Impairment loss on trade receivables",
  FINANCE_COSTS: "Finance costs",
  INCOME_TAX: "Income tax expense",
};
