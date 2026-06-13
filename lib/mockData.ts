// Mock data for frontend development (no database required)

export const mockUser = {
  id: "mock-user-1",
  email: "owner@littleacres.ng",
  name: "Farm Owner",
  role: "OWNER" as const,
  assignedLines: ["POULTRY", "CATTLE", "DAIRY", "MILK_COLLECTION"],
};

export const mockBatches = [
  {
    id: "batch-1",
    batchCode: "L-2026-001",
    type: "LAYER",
    breed: "ISA Brown",
    arrivalDate: new Date("2026-01-08"),
    initialCount: 1865,
    currentCount: 1847,
    status: "ACTIVE",
    supplier: "Ijapari Limited",
    costPerBird: 850,
    notes: "High-quality layer chicks, good health on arrival",
    supplierId: "supplier-1",
    createdAt: new Date("2026-01-08"),
    updatedAt: new Date("2026-05-15"),
    _count: {
      dailyLogs: 127,
    },
    dailyLogs: [
      {
        id: "log-1",
        date: new Date("2026-05-14"),
        mortality: 2,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1650,
        observations: "Good production, weather stable",
      },
      {
        id: "log-2",
        date: new Date("2026-05-13"),
        mortality: 3,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1655,
        observations: "Hot weather, increased water consumption",
      },
      {
        id: "log-3",
        date: new Date("2026-05-12"),
        mortality: 1,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1610,
        observations: "Normal operations",
      },
      {
        id: "log-4",
        date: new Date("2026-05-11"),
        mortality: 2,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1640,
        observations: "Excellent egg size quality",
      },
      {
        id: "log-5",
        date: new Date("2026-05-10"),
        mortality: 1,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1590,
        observations: "Routine health check completed",
      },
      {
        id: "log-6",
        date: new Date("2026-05-09"),
        mortality: 2,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1620,
        observations: "Birds looking healthy",
      },
      {
        id: "log-7",
        date: new Date("2026-05-08"),
        mortality: 3,
        feedBags: 4,
        feedKg: 100,
        eggsCollected: 1580,
        observations: "Started new feed batch",
      },
    ],
  },
  {
    id: "batch-2",
    batchCode: "B-2026-002",
    type: "BROILER",
    breed: "Cobb 500",
    arrivalDate: new Date("2026-03-15"),
    initialCount: 500,
    currentCount: 487,
    status: "ACTIVE",
    supplier: "Zartech Limited",
    costPerBird: 450,
    notes: "Fast-growing broiler strain",
    supplierId: "supplier-1",
    createdAt: new Date("2026-03-15"),
    updatedAt: new Date("2026-05-15"),
    _count: {
      dailyLogs: 61,
    },
    dailyLogs: [
      {
        id: "log-2",
        date: new Date("2026-05-14"),
        mortality: 1,
        feedBags: 3,
        feedKg: 75,
        eggsCollected: 0,
        observations: "Growing well, good appetite",
      },
    ],
  },
  {
    id: "batch-3",
    batchCode: "L-2026-003",
    type: "LAYER",
    breed: "Lohmann Brown",
    arrivalDate: new Date("2026-04-01"),
    initialCount: 2000,
    currentCount: 1985,
    status: "ACTIVE",
    supplier: "Obasanjo Farms",
    costPerBird: 900,
    notes: "Premium layer breed, excellent track record",
    supplierId: "supplier-2",
    createdAt: new Date("2026-04-01"),
    updatedAt: new Date("2026-05-15"),
    _count: {
      dailyLogs: 44,
    },
    dailyLogs: [
      {
        id: "log-3",
        date: new Date("2026-05-14"),
        mortality: 0,
        feedBags: 5,
        feedKg: 125,
        eggsCollected: 0,
        observations: "Pre-laying period, birds healthy",
      },
    ],
  },
];

export const mockDashboardStats = {
  totalActiveBirds: 4319,
  totalEggsToday: 1650,
  mortalityRate: 1.2,
  activeBatchCount: 3,
  mortalityTrend: [
    { date: "May 08", deaths: 3 },
    { date: "May 09", deaths: 2 },
    { date: "May 10", deaths: 1 },
    { date: "May 11", deaths: 2 },
    { date: "May 12", deaths: 1 },
    { date: "May 13", deaths: 3 },
    { date: "May 14", deaths: 2 },
  ],
  eggProductionTrend: [
    { date: "May 08", eggs: 1580 },
    { date: "May 09", eggs: 1620 },
    { date: "May 10", eggs: 1590 },
    { date: "May 11", eggs: 1640 },
    { date: "May 12", eggs: 1610 },
    { date: "May 13", eggs: 1655 },
    { date: "May 14", eggs: 1650 },
  ],
  feedConsumptionTrend: [
    { date: "May 08", feed: 320 },
    { date: "May 09", feed: 315 },
    { date: "May 10", feed: 310 },
    { date: "May 11", feed: 325 },
    { date: "May 12", feed: 305 },
    { date: "May 13", feed: 295 },
    { date: "May 14", feed: 300 },
  ],
  alerts: [
    {
      id: "alert-1",
      type: "vaccination",
      message: "Newcastle disease vaccination due for batch L-2026-001 in 3 days",
      severity: "medium",
      createdAt: new Date("2026-05-15"),
    },
    {
      id: "alert-2",
      type: "stock",
      message: "Feed stock running low - 15 bags remaining",
      severity: "high",
      createdAt: new Date("2026-05-15"),
    },
  ],
};

export const mockVaccinations = [
  {
    id: "vacc-1",
    batchId: "batch-1",
    batch: {
      batchCode: "L-2026-001",
      type: "LAYER",
    },
    vaccineName: "Newcastle Disease",
    scheduledDate: new Date("2026-05-18"),
    administeredDate: null,
    dosage: "1ml per bird",
    administeredById: null,
    status: "SCHEDULED",
  },
  {
    id: "vacc-2",
    batchId: "batch-1",
    batch: {
      batchCode: "L-2026-001",
      type: "LAYER",
    },
    vaccineName: "Gumboro",
    scheduledDate: new Date("2026-01-22"),
    administeredDate: new Date("2026-01-22"),
    dosage: "1 drop",
    administeredById: "user-1",
    status: "COMPLETED",
  },
  {
    id: "vacc-3",
    batchId: "batch-2",
    batch: {
      batchCode: "B-2026-002",
      type: "BROILER",
    },
    vaccineName: "Newcastle Disease",
    scheduledDate: new Date("2026-03-22"),
    administeredDate: new Date("2026-03-22"),
    dosage: "1ml per bird",
    administeredById: "user-1",
    status: "COMPLETED",
  },
];

export const mockSettings = [
  { key: "kgPerBag", value: "25", description: "Kilograms of feed per bag" },
  { key: "defaultChickWeightG", value: "40", description: "Default day-old chick weight in grams" },
  { key: "layerMaturityWeeks", value: "18", description: "Age in weeks when layers reach point of lay (POL)" },
  { key: "currency", value: "NGN", description: "Currency code (Nigerian Naira)" },
  { key: "mortalityAlertThreshold", value: "0.05", description: "Mortality rate threshold for alerts (5%)" },
];

export const mockDailyLogs = [
  {
    id: "log-1",
    batchId: "batch-1",
    date: new Date("2026-05-14"),
    mortality: 2,
    feedBags: 4,
    feedKg: 100,
    eggsCollected: 1650,
    observations: "Good production, weather stable",
    recordedById: "user-1",
    createdAt: new Date("2026-05-14"),
  },
  {
    id: "log-2",
    batchId: "batch-1",
    date: new Date("2026-05-13"),
    mortality: 3,
    feedBags: 4,
    feedKg: 100,
    eggsCollected: 1655,
    observations: "Hot weather, increased water consumption",
    recordedById: "user-1",
    createdAt: new Date("2026-05-13"),
  },
  {
    id: "log-3",
    batchId: "batch-1",
    date: new Date("2026-05-12"),
    mortality: 1,
    feedBags: 4,
    feedKg: 100,
    eggsCollected: 1610,
    observations: "Normal operations",
    recordedById: "user-1",
    createdAt: new Date("2026-05-12"),
  },
];

// Helper function to get batch by ID
export function getMockBatchById(id: string) {
  return mockBatches.find((b) => b.id === id);
}

// Helper function to get batch by code
export function getMockBatchByCode(code: string) {
  return mockBatches.find((b) => b.batchCode === code);
}

// Helper function to calculate batch age in days
export function calculateBatchAge(arrivalDate: Date): { weeks: number; days: number; totalDays: number } {
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - arrivalDate.getTime());
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;
  return { weeks, days, totalDays };
}

// Helper function to format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);
}

// Helper function to format date
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

// ============================================
// FINANCIAL & SALES DATA
// ============================================

export const mockSales = [
  {
    id: "sale-1",
    date: new Date("2026-05-14"),
    type: "EGGS" as const,
    quantity: 1620, // crates
    unitPrice: 2500,
    totalAmount: 4050000,
    customer: "Shoprite Abuja",
    status: "PAID" as const,
    paymentMethod: "BANK_TRANSFER" as const,
  },
  {
    id: "sale-2",
    date: new Date("2026-05-13"),
    type: "EGGS" as const,
    quantity: 1580,
    unitPrice: 2500,
    totalAmount: 3950000,
    customer: "Shoprite Abuja",
    status: "PAID" as const,
    paymentMethod: "BANK_TRANSFER" as const,
  },
  {
    id: "sale-3",
    date: new Date("2026-05-10"),
    type: "BIRDS" as const,
    quantity: 450,
    unitPrice: 4500,
    totalAmount: 2025000,
    customer: "Wuse Market Traders",
    status: "PAID" as const,
    paymentMethod: "CASH" as const,
    notes: "Sold batch B-2026-002 broilers",
  },
  {
    id: "sale-4",
    date: new Date("2026-05-12"),
    type: "EGGS" as const,
    quantity: 1590,
    unitPrice: 2500,
    totalAmount: 3975000,
    customer: "Shoprite Abuja",
    status: "PENDING" as const,
    paymentMethod: "BANK_TRANSFER" as const,
  },
];

export const mockProcurement = [
  {
    id: "proc-1",
    date: new Date("2026-05-10"),
    category: "FEED",
    item: "Layer Feed (25kg bags)",
    quantity: 200,
    unitPrice: 12500,
    totalAmount: 2500000,
    supplier: "Grand Cereals Limited",
    status: "DELIVERED" as const,
    paymentStatus: "PAID" as const,
  },
  {
    id: "proc-2",
    date: new Date("2026-05-08"),
    category: "MEDICINE",
    item: "Newcastle Vaccine",
    quantity: 10,
    unitPrice: 15000,
    totalAmount: 150000,
    supplier: "Zartech Veterinary",
    status: "DELIVERED" as const,
    paymentStatus: "PAID" as const,
  },
  {
    id: "proc-3",
    date: new Date("2026-04-01"),
    category: "CHICKS",
    item: "Day-old Layer Chicks",
    quantity: 2000,
    unitPrice: 850,
    totalAmount: 1700000,
    supplier: "Obasanjo Farms",
    status: "DELIVERED" as const,
    paymentStatus: "PAID" as const,
  },
  {
    id: "proc-4",
    date: new Date("2026-05-14"),
    category: "EQUIPMENT",
    item: "Automatic Drinkers",
    quantity: 20,
    unitPrice: 8500,
    totalAmount: 170000,
    supplier: "Farmtech Nigeria",
    status: "PENDING" as const,
    paymentStatus: "PENDING" as const,
  },
  {
    id: "proc-5",
    date: new Date("2026-05-12"),
    category: "FEED",
    item: "Broiler Starter Feed",
    quantity: 100,
    unitPrice: 13000,
    totalAmount: 1300000,
    supplier: "Grand Cereals Limited",
    status: "DELIVERED" as const,
    paymentStatus: "PENDING" as const,
  },
];

export const mockInventory = [
  {
    id: "inv-1",
    item: "Layer Feed (25kg)",
    category: "FEED",
    currentStock: 115,
    unit: "bags",
    reorderLevel: 50,
    unitCost: 12500,
    totalValue: 1437500,
    lastRestocked: new Date("2026-05-10"),
    supplier: "Grand Cereals Limited",
  },
  {
    id: "inv-2",
    item: "Broiler Feed (25kg)",
    category: "FEED",
    currentStock: 45,
    unit: "bags",
    reorderLevel: 30,
    unitCost: 13000,
    totalValue: 585000,
    lastRestocked: new Date("2026-05-12"),
    supplier: "Grand Cereals Limited",
  },
  {
    id: "inv-3",
    item: "Newcastle Vaccine",
    category: "MEDICINE",
    currentStock: 8,
    unit: "vials",
    reorderLevel: 5,
    unitCost: 15000,
    totalValue: 120000,
    lastRestocked: new Date("2026-05-08"),
    supplier: "Zartech Veterinary",
  },
  {
    id: "inv-4",
    item: "Antibiotics (Tylosin)",
    category: "MEDICINE",
    currentStock: 12,
    unit: "bottles",
    reorderLevel: 6,
    unitCost: 8500,
    totalValue: 102000,
    lastRestocked: new Date("2026-05-01"),
    supplier: "Zartech Veterinary",
  },
  {
    id: "inv-5",
    item: "Egg Crates",
    category: "SUPPLIES",
    currentStock: 250,
    unit: "pieces",
    reorderLevel: 100,
    unitCost: 450,
    totalValue: 112500,
    lastRestocked: new Date("2026-04-20"),
    supplier: "Local Supplier",
  },
];

export const mockFinancialSummary = {
  thisMonth: {
    revenue: 15975000, // Total sales for May
    expenses: 5820000, // Feed, medicine, equipment
    profit: 10155000,
    profitMargin: 63.6,
  },
  lastMonth: {
    revenue: 18250000,
    expenses: 6100000,
    profit: 12150000,
    profitMargin: 66.6,
  },
  yearToDate: {
    revenue: 72500000,
    expenses: 28750000,
    profit: 43750000,
    profitMargin: 60.3,
  },
  revenueByCategory: [
    { category: "Egg Sales", amount: 14000000, percentage: 87.6 },
    { category: "Bird Sales", amount: 1975000, percentage: 12.4 },
  ],
  expensesByCategory: [
    { category: "Feed", amount: 3800000, percentage: 65.3 },
    { category: "Medicine & Vaccines", amount: 420000, percentage: 7.2 },
    { category: "Labor", amount: 850000, percentage: 14.6 },
    { category: "Equipment", amount: 170000, percentage: 2.9 },
    { category: "Utilities", amount: 580000, percentage: 10.0 },
  ],
  monthlyTrend: [
    { month: "Jan", revenue: 12500000, expenses: 5200000, profit: 7300000 },
    { month: "Feb", revenue: 13800000, expenses: 5400000, profit: 8400000 },
    { month: "Mar", revenue: 15200000, expenses: 5800000, profit: 9400000 },
    { month: "Apr", revenue: 14050000, expenses: 5850000, profit: 8200000 },
    { month: "May", revenue: 15975000, expenses: 5820000, profit: 10155000 },
  ],
};

// ============================================
// ENHANCED DASHBOARD STATS
// ============================================

export const mockEnhancedDashboardStats = {
  // Financial KPIs
  monthlyRevenue: 15975000,
  monthlyProfit: 10155000,
  profitMargin: 63.6,

  // Production KPIs
  totalActiveBirds: 4319,
  totalEggsToday: 1650,
  avgEggsPerBird: 0.89,
  mortalityRate: 1.2,
  activeBatchCount: 3,

  // Inventory Alerts
  lowStockItems: 2, // Items below reorder level
  pendingProcurement: 2,

  // Sales KPIs
  pendingPayments: 3975000,
  salesThisWeek: 12000000,

  // Quick Stats for Cards
  stats: {
    revenue: {
      current: 15975000,
      previous: 14050000,
      change: 13.7,
      trend: "up",
    },
    profit: {
      current: 10155000,
      previous: 8200000,
      change: 23.8,
      trend: "up",
    },
    production: {
      current: 11385, // eggs this week
      previous: 10950,
      change: 3.9,
      trend: "up",
    },
    efficiency: {
      current: 89.3, // HDP%
      previous: 87.1,
      change: 2.2,
      trend: "up",
    },
  },
};
