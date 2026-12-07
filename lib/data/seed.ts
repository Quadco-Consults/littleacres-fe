// Demo seed data. The original mock files were authored around 15-May-2026;
// every date is shifted so the seed always looks "current" (today's eggs,
// this month's revenue, upcoming vaccinations all have data).
//
// Everything here must be deterministic for a given calendar day: the server
// and the browser both build the seed, and React compares their output while
// hydrating.

import { addDays, differenceInCalendarDays, differenceInDays, startOfDay, startOfMonth, subMonths } from "date-fns";
import { mockBatches, mockInventory, mockProcurement, mockSales } from "@/lib/mockData";
import {
  mockLivestock,
  mockMilkRecords,
  mockCalvingRecords,
  mockHealthRecords,
  mockWeightRecords,
} from "@/lib/mockLivestock";
import { mockOrders, mockProducts } from "@/lib/mockProducts";
import { toDateKey } from "@/lib/format";
import { createLedgerSeed } from "@/lib/accounting/seedLedger";
import type {
  Batch,
  DailyLog,
  FarmDB,
  FarmSettings,
  InventoryItem,
  ProcurementItem,
  ProductionRecord,
  Sale,
  Vaccination,
} from "./types";

export const DB_VERSION = 4;

const MOCK_AUTHORED_ON = new Date("2026-05-15T00:00:00");

/** Recursively move every Date in a value forward by `days`. */
function shiftDates<T>(value: T, days: number): T {
  if (value instanceof Date) return addDays(value, days) as T;
  if (Array.isArray(value)) return value.map((v) => shiftDates(v, days)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = shiftDates(v, days);
    return out as T;
  }
  return value;
}

/** Small seeded PRNG so generated history is identical on server and client. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBSERVATIONS = [
  "Birds active, normal feed intake",
  "Hot afternoon, increased water consumption",
  "Litter changed in pen 2",
  "Routine health check — no issues",
  "Good egg shell quality",
  "Slight drop in appetite in the evening",
  "",
  "",
];

export const DEFAULT_SETTINGS: FarmSettings = {
  farmName: "Little Acres Ranch",
  farmAddress: "Kuje, Abuja, FCT, Nigeria",
  farmPhone: "+234 803 123 4567",
  farmEmail: "info@littleacres.farm",
  farmLogo: null,
  kgPerBag: 25,
  feedPricePerBag: 12500,
  layerMaturityWeeks: 18,
  mortalityAlertPercent: 0.5,
  eggsPerCrate: 30,
  eggWeightG: 60,
  broilerTargetWeightKg: 2.5,
  currency: "NGN",
  taxRatePercent: 7.5,
  paymentTermsDays: 30,
  notifications: {
    lowStock: true,
    vaccinationReminders: true,
    highMortality: true,
    dailySummary: false,
  },
};

function generateDailyLogs(batches: Batch[], today: Date): DailyLog[] {
  const logs: DailyLog[] = [];
  const HISTORY_DAYS = 21;

  batches.forEach((batch, bi) => {
    const rand = mulberry32(1000 + bi * 97);
    for (let d = HISTORY_DAYS; d >= 1; d--) {
      const day = addDays(today, -d);
      if (day < startOfDay(batch.arrivalDate)) continue;
      const ageWeeks = differenceInDays(day, batch.arrivalDate) / 7;
      const isLayer = batch.type === "LAYER";
      const laying = isLayer && ageWeeks >= DEFAULT_SETTINGS.layerMaturityWeeks;

      const gPerBird = isLayer ? (laying ? 115 : Math.min(30 + ageWeeks * 5, 90)) : Math.min(40 + ageWeeks * 18, 180);
      const feedKg = Math.round((batch.currentCount * gPerBird) / 1000 / 5) * 5;
      const hdp = 0.84 + rand() * 0.08;
      const r = rand();
      const mortality = r < 0.35 ? 0 : r < 0.7 ? 1 : r < 0.9 ? 2 : 3;

      logs.push({
        id: `log-${batch.id}-${d}`,
        batchId: batch.id,
        date: toDateKey(day),
        mortality,
        feedKg,
        eggsCollected: laying ? Math.round(batch.currentCount * hdp) : 0,
        observations: OBSERVATIONS[Math.floor(rand() * OBSERVATIONS.length)]!,
        recordedBy: "Musa Abdullahi",
        createdAt: day,
      });
    }
  });

  return logs;
}

function generateProduction(batches: Batch[], logs: DailyLog[]): ProductionRecord[] {
  const byId = new Map(batches.map((b) => [b.id, b]));
  return logs
    .filter((l) => l.eggsCollected > 0)
    .slice(-14)
    .map((l, i) => ({
      id: `prod-${l.id}`,
      date: new Date(`${l.date}T08:00:00`),
      batchId: l.batchId,
      batchCode: byId.get(l.batchId)?.batchCode ?? "",
      eggsCollected: l.eggsCollected,
      brokenEggs: 8 + ((i * 7) % 15),
      qualityGrade: i % 5 === 0 ? "B" : "A",
      notes: "",
    }));
}

function vaccinations(today: Date, batches: Batch[]): Vaccination[] {
  const code = (id: string) => batches.find((b) => b.id === id)?.batchCode ?? "";
  const day = (n: number) => toDateKey(addDays(today, n));
  return [
    {
      id: "vac-1",
      batchId: "batch-1",
      batchCode: code("batch-1"),
      vaccineName: "Newcastle Disease (NCD)",
      scheduledDate: day(2),
      dose: "1 drop per bird",
      cost: 45000,
      notes: "Booster — intraocular administration",
      status: "UPCOMING",
    },
    {
      id: "vac-2",
      batchId: "batch-3",
      batchCode: code("batch-3"),
      vaccineName: "Infectious Bursal Disease (Gumboro)",
      scheduledDate: day(5),
      dose: "1 drop per bird",
      cost: 38000,
      notes: "Second dose — drinking water method",
      status: "UPCOMING",
    },
    {
      id: "vac-3",
      batchId: "batch-3",
      batchCode: code("batch-3"),
      vaccineName: "Fowl Pox",
      scheduledDate: day(-3),
      dose: "Wing web puncture",
      cost: 42000,
      notes: "Single dose at 6 weeks",
      status: "OVERDUE",
    },
    {
      id: "vac-4",
      batchId: "batch-1",
      batchCode: code("batch-1"),
      vaccineName: "Marek's Disease",
      scheduledDate: day(-30),
      administeredDate: day(-30),
      dose: "Subcutaneous — 0.2 ml per chick",
      cost: 55000,
      notes: "Day-old vaccination at hatchery",
      administeredBy: "Dr. Ibrahim (Vet)",
      status: "COMPLETED",
    },
    {
      id: "vac-5",
      batchId: "batch-2",
      batchCode: code("batch-2"),
      vaccineName: "Newcastle Disease (NCD)",
      scheduledDate: day(-15),
      administeredDate: day(-15),
      dose: "1 drop per bird",
      cost: 40000,
      notes: "First dose completed successfully",
      administeredBy: "Dr. Ibrahim (Vet)",
      status: "COMPLETED",
    },
  ];
}

/** Drop the nested demo logs; the store keeps logs in their own collection. */
function toBatch(b: (typeof mockBatches)[number]): Batch {
  const rest: Partial<typeof b> = { ...b };
  delete rest.dailyLogs;
  delete rest._count;
  return { ...(rest as Omit<typeof b, "dailyLogs" | "_count">), image: null };
}

/** The mock file records eggs, not crates, at an old price. Convert to crates at today's price. */
function normaliseMockSale(s: Sale): Sale {
  if (s.type !== "EGGS") return s;
  const quantity = Math.round(s.quantity / 30) * 5; // a few days' collection per drop
  return { ...s, quantity, unitPrice: 5400, totalAmount: quantity * 5400 };
}

const BATCH_AGE_WEEKS: Record<string, number> = { "batch-1": 40, "batch-2": 5, "batch-3": 12 };

const EGG_CUSTOMERS = ["Shoprite Abuja", "Wuse Market Traders", "Kuje Supermart", "Gwagwalada Bakers", "Hotel Royal Choice"];
const BIRD_CUSTOMERS = ["Wuse Market Traders", "Kubwa Poultry Sellers", "Hotel Royal Choice"];

/** Five previous months of sales so revenue trends are meaningful. Current-month sales come from the mock file. */
function generateSalesHistory(today: Date): Sale[] {
  const rand = mulberry32(42);
  const sales: Sale[] = [];
  for (let m = 5; m >= 1; m--) {
    const month = startOfMonth(subMonths(today, m));
    const n = 5 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const date = addDays(month, 2 + Math.floor((i * 26) / n));
      // ~1,600 crates a month from ~1,800 laying hens, sold in 6–8 drops
      const quantity = 180 + Math.round(rand() * 12) * 10; // crates
      const unitPrice = 5200 + Math.round(rand() * 8) * 50;
      sales.push({
        id: `sale-h${m}-${i}`,
        date,
        type: "EGGS",
        quantity,
        unitPrice,
        totalAmount: quantity * unitPrice,
        customer: EGG_CUSTOMERS[Math.floor(rand() * EGG_CUSTOMERS.length)]!,
        status: "PAID",
        paymentMethod: rand() > 0.3 ? "BANK_TRANSFER" : "CASH",
      });
    }
    if (m % 2 === 1) {
      const quantity = 300 + Math.round(rand() * 20) * 10;
      sales.push({
        id: `sale-h${m}-b`,
        date: addDays(month, 20),
        type: "BIRDS",
        quantity,
        unitPrice: 4500,
        totalAmount: quantity * 4500,
        customer: BIRD_CUSTOMERS[Math.floor(rand() * BIRD_CUSTOMERS.length)]!,
        status: "PAID",
        paymentMethod: "CASH",
        notes: "Broiler batch sale",
      });
    }
  }
  return sales;
}

function generateProcurementHistory(today: Date): ProcurementItem[] {
  const rand = mulberry32(7);
  const items: ProcurementItem[] = [];
  for (let m = 5; m >= 1; m--) {
    const month = startOfMonth(subMonths(today, m));
    const lines: [string, string, number, number, string][] = [
      ["FEED", "Layer Feed (25kg bags)", 380 + Math.round(rand() * 6) * 10, 12500, "Grand Cereals Limited"],
      ["FEED", "Broiler Starter Feed", 40 + Math.round(rand() * 4) * 10, 13000, "Grand Cereals Limited"],
      ["MEDICINE", "Vitamins & Antibiotics", 6 + Math.round(rand() * 6), 8500, "Zartech Veterinary"],
      ["SUPPLIES", "Egg Crates", 400, 450, "Local Supplier"],
    ];
    lines.forEach(([category, item, quantity, unitPrice, supplier], i) =>
      items.push({
        id: `proc-h${m}-${i}`,
        date: addDays(month, 3 + i * 6),
        category,
        item,
        quantity,
        unitPrice,
        totalAmount: quantity * unitPrice,
        supplier,
        status: "DELIVERED",
        paymentStatus: "PAID",
      })
    );
  }
  return items;
}

export function createSeed(now: Date = new Date()): FarmDB {
  const today = startOfDay(now);
  const shift = differenceInCalendarDays(today, MOCK_AUTHORED_ON);

  // Give each flock a realistic age today: a laying flock near peak, a broiler
  // flock close to market weight and a pullet flock still in rearing.
  const batches: Batch[] = shiftDates(
    mockBatches.map((b) => toBatch(b)),
    shift
  ).map((b) => {
    const weeks = BATCH_AGE_WEEKS[b.id];
    if (weeks === undefined) return b;
    const arrivalDate = addDays(today, -weeks * 7 - 3);
    return { ...b, arrivalDate, createdAt: arrivalDate };
  });
  const dailyLogs = generateDailyLogs(batches, today);

  const operational = {
    version: DB_VERSION,
    batches,
    dailyLogs,
    farmDayLogs: [],
    production: generateProduction(batches, dailyLogs),
    vaccinations: vaccinations(today, batches),
    sales: [...generateSalesHistory(today), ...shiftDates((mockSales as Sale[]).map(normaliseMockSale), shift)],
    orders: shiftDates(mockOrders, shift),
    products: mockProducts,
    procurement: [...generateProcurementHistory(today), ...shiftDates(mockProcurement as ProcurementItem[], shift)],
    inventory: shiftDates(mockInventory as InventoryItem[], shift),
    reconciliations: [],
    livestock: shiftDates(mockLivestock, shift),
    milkRecords: shiftDates(mockMilkRecords, shift),
    calvingRecords: shiftDates(mockCalvingRecords, shift),
    healthRecords: shiftDates(mockHealthRecords, shift),
    weightRecords: shiftDates(mockWeightRecords, shift),
    settings: DEFAULT_SETTINGS,
    session: null,
  };
  return { ...operational, ledger: createLedgerSeed(operational, now) };
}
