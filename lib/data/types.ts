// Domain types for the Little Acres client data store.
// Shapes mirror the original mock data so existing pages keep working.

export type {
  Livestock,
  MilkRecord,
  CalvingRecord,
  HealthRecord,
  WeightRecord,
} from "@/lib/mockLivestock";
export type { Product, CartItem, CustomerOrder } from "@/lib/mockProducts";

import type {
  Livestock,
  MilkRecord,
  CalvingRecord,
  HealthRecord,
  WeightRecord,
} from "@/lib/mockLivestock";
import type { Product, CustomerOrder } from "@/lib/mockProducts";
import type { LedgerState } from "@/lib/accounting/types";

export type Role = "OWNER" | "MANAGER" | "FIELD_WORKER" | "VET" | "ACCOUNTANT";

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  MANAGER: "Farm Manager",
  FIELD_WORKER: "Field Worker",
  VET: "Veterinarian",
  ACCOUNTANT: "Accountant",
};

export interface Session {
  id: string;
  name: string;
  email: string;
  role: Role;
  signedInAt: string;
}

export type BatchType = "LAYER" | "BROILER";
export type BatchStatus = "ACTIVE" | "SOLD" | "CLOSED";

export interface Batch {
  id: string;
  batchCode: string;
  type: BatchType | string;
  breed: string;
  arrivalDate: Date;
  initialCount: number;
  currentCount: number;
  status: BatchStatus | string;
  supplier: string;
  costPerBird: number;
  notes: string;
  supplierId: string;
  createdAt: Date;
  updatedAt: Date;
  image?: string | null;
}

/** One row of the poultry logbook: one batch, one day. Source of truth for mortality, feed and eggs. */
export interface DailyLog {
  id: string;
  batchId: string;
  /** yyyy-MM-dd */
  date: string;
  mortality: number;
  feedKg: number;
  eggsCollected: number;
  observations: string;
  recordedBy: string;
  createdAt: Date;
}

export interface ItemUsage {
  itemId: string;
  itemName: string;
  quantity: number;
  purpose: string;
}

/** Farm-wide notes and consumables used on a given day (not tied to one batch). */
export interface FarmDayLog {
  id: string;
  /** yyyy-MM-dd */
  date: string;
  itemUsage: ItemUsage[];
  observations: string;
  recordedBy: string;
  updatedAt: Date;
}

export interface ProductionRecord {
  id: string;
  date: Date;
  batchId: string;
  batchCode: string;
  eggsCollected: number;
  brokenEggs: number;
  qualityGrade: "A" | "B" | "C";
  notes?: string;
}

export type VaccinationStatus = "UPCOMING" | "OVERDUE" | "COMPLETED";

export interface Vaccination {
  id: string;
  batchId: string;
  batchCode: string;
  vaccineName: string;
  /** yyyy-MM-dd */
  scheduledDate: string;
  administeredDate?: string;
  dose: string;
  cost: number;
  notes: string;
  administeredBy?: string;
  status: VaccinationStatus;
}

export interface Sale {
  id: string;
  date: Date;
  type: "EGGS" | "BIRDS";
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  customer: string;
  status: "PAID" | "PENDING";
  paymentMethod: "BANK_TRANSFER" | "CASH" | "MOBILE_MONEY" | "POS";
  notes?: string;
}

export interface ProcurementItem {
  id: string;
  date: Date;
  category: string;
  item: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  supplier: string;
  status: "DELIVERED" | "PENDING" | "CANCELLED";
  paymentStatus: "PAID" | "PENDING";
  notes?: string;
}

export interface InventoryItem {
  id: string;
  item: string;
  category: string;
  currentStock: number;
  unit: string;
  reorderLevel: number;
  unitCost: number;
  totalValue: number;
  lastRestocked: Date;
  supplier: string;
}

export interface ReconciliationLine {
  itemId: string;
  itemName: string;
  category: string;
  unit: string;
  systemStock: number;
  physicalCount: number;
  variance: number;
  varianceValue: number;
  notes: string;
}

export interface Reconciliation {
  id: string;
  /** yyyy-MM-dd */
  date: string;
  performedBy: string;
  lines: ReconciliationLine[];
  notes: string;
  status: "COMPLETED" | "PENDING_REVIEW";
  createdAt: Date;
}

export interface FarmSettings {
  farmName: string;
  farmAddress: string;
  farmPhone: string;
  farmEmail: string;
  farmLogo: string | null;
  kgPerBag: number;
  /** Price of one bag of layer feed, used for feed-cost estimates. */
  feedPricePerBag: number;
  layerMaturityWeeks: number;
  /** Daily mortality as % of flock that raises an alert. */
  mortalityAlertPercent: number;
  eggsPerCrate: number;
  /** Average egg weight (g), for egg-mass and FCR estimates. */
  eggWeightG: number;
  /** Market-ready live weight for broilers (kg). */
  broilerTargetWeightKg: number;
  currency: "NGN";
  /** VAT applied to invoices (%). Nigeria standard rate is 7.5. */
  taxRatePercent: number;
  /** Default credit period for unpaid sales (days). */
  paymentTermsDays: number;
  notifications: {
    lowStock: boolean;
    vaccinationReminders: boolean;
    highMortality: boolean;
    dailySummary: boolean;
  };
}

export interface FarmDB {
  version: number;
  batches: Batch[];
  dailyLogs: DailyLog[];
  farmDayLogs: FarmDayLog[];
  production: ProductionRecord[];
  vaccinations: Vaccination[];
  sales: Sale[];
  orders: CustomerOrder[];
  products: Product[];
  procurement: ProcurementItem[];
  inventory: InventoryItem[];
  reconciliations: Reconciliation[];
  livestock: Livestock[];
  milkRecords: MilkRecord[];
  calvingRecords: CalvingRecord[];
  healthRecords: HealthRecord[];
  weightRecords: WeightRecord[];
  settings: FarmSettings;
  session: Session | null;
  /** General ledger, fixed-asset register and IFRS measurements. */
  ledger: LedgerState;
}

export type CollectionKey = {
  [K in keyof FarmDB]: FarmDB[K] extends unknown[] ? K : never;
}[keyof FarmDB];
