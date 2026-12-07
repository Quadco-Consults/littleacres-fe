// Accounting domain types. All money in the ledger is stored in KOBO
// (integer, ₦1 = 100 kobo) so totals never suffer floating-point drift.

export type AccountClass = "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";

/** Where an account is presented in the IFRS statements (IAS 1). */
export type StatementLine =
  // Statement of financial position
  | "PPE"
  | "BIO_NON_CURRENT"
  | "BIO_CURRENT"
  | "INVENTORIES"
  | "RECEIVABLES"
  | "OTHER_CURRENT_ASSETS"
  | "CASH"
  | "SHARE_CAPITAL"
  | "RETAINED_EARNINGS"
  | "OTHER_RESERVES"
  | "BORROWINGS_NON_CURRENT"
  | "PAYABLES"
  | "TAX_LIABILITIES"
  | "CONTRACT_LIABILITIES"
  | "BORROWINGS_CURRENT"
  // Statement of profit or loss
  | "REVENUE"
  | "COST_OF_SALES"
  | "FV_BIO"
  | "OTHER_INCOME"
  | "OPERATING_EXPENSES"
  | "IMPAIRMENT"
  | "FINANCE_COSTS"
  | "INCOME_TAX";

/** IAS 7 classification used by the direct-method cash-flow statement. */
export type CashFlowClass = "CASH" | "OPERATING" | "INVESTING" | "FINANCING";

export interface Account {
  code: string;
  name: string;
  class: AccountClass;
  line: StatementLine;
  cashFlow: CashFlowClass;
  /** Contra accounts carry the opposite balance (accumulated depreciation, ECL allowance). */
  contra?: boolean;
  /** System accounts are used by automatic posting and cannot be deactivated. */
  system?: boolean;
  active: boolean;
  description?: string;
}

export type JournalSource =
  | "MANUAL"
  | "OPENING"
  | "SALE"
  | "RECEIPT"
  | "ORDER"
  | "PURCHASE"
  | "PAYMENT"
  | "FEED"
  | "CONSUMABLES"
  | "STOCK_COUNT"
  | "INVENTORY_ADJUSTMENT"
  | "DEPRECIATION"
  | "FAIR_VALUE"
  | "ECL"
  | "REVERSAL";

export interface JournalLine {
  account: string;
  /** kobo, >= 0 */
  debit: number;
  /** kobo, >= 0 */
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  /** JV-2026-000123, sequential per calendar year */
  number: string;
  /** yyyy-MM-dd */
  date: string;
  memo: string;
  source: JournalSource;
  /** Stable key of the operational record that produced this entry (automatic postings). */
  sourceKey?: string;
  /** Snapshot of the source data the entry was built from; a change triggers reversal + repost. */
  basis?: string;
  reference?: string;
  lines: JournalLine[];
  /** Set on an entry that has been reversed (it stays in the ledger for the audit trail). */
  reversedBy?: string;
  /** Set on the reversing entry. */
  reversalOf?: string;
  createdBy: string;
  createdAt: Date;
}

export type DepreciationMethod = "STRAIGHT_LINE";

export interface FixedAsset {
  id: string;
  name: string;
  /** PPE cost account, e.g. 1130 */
  assetAccount: string;
  /** Contra account, e.g. 1152 */
  accumDepAccount: string;
  /** yyyy-MM-dd */
  acquisitionDate: string;
  /** kobo */
  cost: number;
  /** kobo */
  residualValue: number;
  /** 0 = not depreciated (land) */
  usefulLifeMonths: number;
  method: DepreciationMethod;
  disposedOn?: string;
  /** Present when created automatically from a procurement record. */
  sourceKey?: string;
  notes?: string;
}

export type BioGroup = "LAYERS_LAYING" | "LAYERS_REARING" | "BROILERS" | "CATTLE_MATURE" | "CATTLE_YOUNG" | "SMALL_RUMINANTS";

export interface BioValuationLine {
  group: BioGroup;
  label: string;
  account: string;
  quantity: number;
  /** naira per head (fair value, before costs to sell) */
  fairValuePerHead: number;
  costToSellPercent: number;
  /** kobo: quantity × FV × (1 − CTS%) */
  value: number;
}

/** IAS 41 measurement of biological assets at fair value less costs to sell. */
export interface BioValuation {
  id: string;
  /** yyyy-MM-dd */
  date: string;
  lines: BioValuationLine[];
  /** kobo, carrying amount per account before remeasurement */
  carryingBefore: Record<string, number>;
  /** kobo, positive = gain */
  gainOrLoss: number;
  entryId?: string;
  createdBy: string;
  createdAt: Date;
}

export interface AccountingSettings {
  /** 1 = January */
  fiscalYearStartMonth: number;
  /** Date of the opening balances (yyyy-MM-dd). Nothing is auto-posted on or before it. */
  ledgerStartDate: string;
  /** Entries dated on or before this date are locked (yyyy-MM-dd). */
  lockedThrough: string | null;
  /** Farm produce (eggs, live birds, milk) is VAT-exempt in Nigeria; this controls input VAT on purchases. */
  vatRegistered: boolean;
  vatRatePercent: number;
  /** Costs to sell (transport, levies, commission) as % of fair value — IAS 41 */
  costToSellPercent: number;
  /** Fair value per head in naira (Level 2: observable local market prices) */
  fairValues: Record<BioGroup, number>;
  /** Expected credit loss rates by days past due (IFRS 9 simplified approach) */
  eclRates: { current: number; d30: number; d60: number; d90: number };
  defaultEquipmentLifeMonths: number;
  lastSyncAt: Date | null;
}

export interface LedgerState {
  accounts: Account[];
  journals: JournalEntry[];
  fixedAssets: FixedAsset[];
  bioValuations: BioValuation[];
  accountingSettings: AccountingSettings;
}
