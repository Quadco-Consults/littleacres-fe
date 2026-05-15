// Mock data for individual livestock management

export interface Livestock {
  id: string;
  tagNumber: string;
  name?: string;
  type: "CATTLE" | "GOAT" | "SHEEP";
  breed: string;
  gender: "BULL" | "COW" | "HEIFER" | "STEER" | "CALF" | "BUCK" | "DOE" | "RAM" | "EWE";
  dateOfBirth: Date;
  acquisitionMethod: "BORN_ON_FARM" | "PURCHASED" | "DONATED" | "INHERITED";
  acquisitionDate: Date;
  acquisitionCost?: number;
  currentWeight?: number;
  status: "ACTIVE" | "SOLD" | "DECEASED" | "TRANSFERRED";
  location: string;
  motherId?: string;
  fatherId?: string;
  image?: string;
}

export interface MilkRecord {
  id: string;
  livestockId: string;
  date: Date;
  morningYield: number; // liters
  eveningYield: number; // liters
  totalYield: number; // liters
  quality: "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
  notes?: string;
}

export interface CalvingRecord {
  id: string;
  motherId: string;
  calvingDate: Date;
  breedingDate?: Date;
  bullId?: string;
  bullName?: string;
  calfId?: string;
  calfGender?: "MALE" | "FEMALE";
  calfWeight?: number;
  calvingDifficulty: "EASY" | "ASSISTED" | "DIFFICULT" | "CESAREAN";
  healthStatus: "HEALTHY" | "COMPLICATIONS" | "DECEASED";
  notes?: string;
}

export interface HealthRecord {
  id: string;
  livestockId: string;
  date: Date;
  type: "VACCINATION" | "DEWORMING" | "TREATMENT" | "VET_VISIT" | "CHECKUP";
  description: string;
  medication?: string;
  dosage?: string;
  veterinarian?: string;
  cost?: number;
  nextDueDate?: Date;
  notes?: string;
}

export interface WeightRecord {
  id: string;
  livestockId: string;
  date: Date;
  weight: number; // kg
  bodyConditionScore?: number; // 1-5 scale
  notes?: string;
}

// Mock Livestock Data
export const mockLivestock: Livestock[] = [
  {
    id: "liv-001",
    tagNumber: "COW-2026-001",
    name: "Bella",
    type: "CATTLE",
    breed: "Friesian",
    gender: "COW",
    dateOfBirth: new Date("2020-03-15"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2021-01-10"),
    acquisitionCost: 450000,
    currentWeight: 520,
    status: "ACTIVE",
    location: "Pen A - Dairy Section",
  },
  {
    id: "liv-002",
    tagNumber: "COW-2026-002",
    name: "Rosie",
    type: "CATTLE",
    breed: "Red Bororo",
    gender: "COW",
    dateOfBirth: new Date("2019-08-22"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2020-11-05"),
    acquisitionCost: 380000,
    currentWeight: 480,
    status: "ACTIVE",
    location: "Pen A - Dairy Section",
  },
  {
    id: "liv-003",
    tagNumber: "BULL-2026-001",
    name: "Thunder",
    type: "CATTLE",
    breed: "Friesian",
    gender: "BULL",
    dateOfBirth: new Date("2019-05-10"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2021-06-15"),
    acquisitionCost: 550000,
    currentWeight: 750,
    status: "ACTIVE",
    location: "Pen D - Bull Pen",
  },
  {
    id: "liv-004",
    tagNumber: "CALF-2026-001",
    name: "Daisy",
    type: "CATTLE",
    breed: "Friesian",
    gender: "HEIFER",
    dateOfBirth: new Date("2025-09-12"),
    acquisitionMethod: "BORN_ON_FARM",
    acquisitionDate: new Date("2025-09-12"),
    currentWeight: 85,
    status: "ACTIVE",
    location: "Pen B - Calf Area",
    motherId: "liv-001",
    fatherId: "liv-003",
  },
  {
    id: "liv-005",
    tagNumber: "COW-2026-003",
    name: "Luna",
    type: "CATTLE",
    breed: "White Fulani",
    gender: "COW",
    dateOfBirth: new Date("2018-11-30"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2020-04-20"),
    acquisitionCost: 420000,
    currentWeight: 495,
    status: "ACTIVE",
    location: "Pen A - Dairy Section",
  },
  {
    id: "liv-006",
    tagNumber: "GOAT-2026-001",
    name: "Billy",
    type: "GOAT",
    breed: "West African Dwarf",
    gender: "BUCK",
    dateOfBirth: new Date("2023-02-14"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2023-05-10"),
    acquisitionCost: 35000,
    currentWeight: 42,
    status: "ACTIVE",
    location: "Goat Pen",
  },
  {
    id: "liv-007",
    tagNumber: "GOAT-2026-002",
    name: "Nanny",
    type: "GOAT",
    breed: "West African Dwarf",
    gender: "DOE",
    dateOfBirth: new Date("2023-04-20"),
    acquisitionMethod: "PURCHASED",
    acquisitionDate: new Date("2023-08-15"),
    acquisitionCost: 32000,
    currentWeight: 38,
    status: "ACTIVE",
    location: "Goat Pen",
  },
  {
    id: "liv-008",
    tagNumber: "CALF-2026-002",
    type: "CATTLE",
    breed: "Red Bororo",
    gender: "CALF",
    dateOfBirth: new Date("2026-02-10"),
    acquisitionMethod: "BORN_ON_FARM",
    acquisitionDate: new Date("2026-02-10"),
    currentWeight: 65,
    status: "ACTIVE",
    location: "Pen B - Calf Area",
    motherId: "liv-002",
    fatherId: "liv-003",
  },
];

// Mock Milk Production Records
export const mockMilkRecords: MilkRecord[] = [
  {
    id: "milk-001",
    livestockId: "liv-001",
    date: new Date("2026-05-15"),
    morningYield: 8.5,
    eveningYield: 7.2,
    totalYield: 15.7,
    quality: "EXCELLENT",
  },
  {
    id: "milk-002",
    livestockId: "liv-001",
    date: new Date("2026-05-14"),
    morningYield: 8.3,
    eveningYield: 7.5,
    totalYield: 15.8,
    quality: "EXCELLENT",
  },
  {
    id: "milk-003",
    livestockId: "liv-002",
    date: new Date("2026-05-15"),
    morningYield: 6.5,
    eveningYield: 5.8,
    totalYield: 12.3,
    quality: "GOOD",
  },
  {
    id: "milk-004",
    livestockId: "liv-002",
    date: new Date("2026-05-14"),
    morningYield: 6.8,
    eveningYield: 6.0,
    totalYield: 12.8,
    quality: "GOOD",
  },
  {
    id: "milk-005",
    livestockId: "liv-005",
    date: new Date("2026-05-15"),
    morningYield: 7.0,
    eveningYield: 6.5,
    totalYield: 13.5,
    quality: "GOOD",
  },
];

// Mock Calving Records
export const mockCalvingRecords: CalvingRecord[] = [
  {
    id: "calv-001",
    motherId: "liv-001",
    calvingDate: new Date("2025-09-12"),
    breedingDate: new Date("2024-12-05"),
    bullId: "liv-003",
    bullName: "Thunder",
    calfId: "liv-004",
    calfGender: "FEMALE",
    calfWeight: 32,
    calvingDifficulty: "EASY",
    healthStatus: "HEALTHY",
    notes: "Smooth delivery, calf nursing well",
  },
  {
    id: "calv-002",
    motherId: "liv-002",
    calvingDate: new Date("2026-02-10"),
    breedingDate: new Date("2025-05-15"),
    bullId: "liv-003",
    bullName: "Thunder",
    calfId: "liv-008",
    calfGender: "MALE",
    calfWeight: 28,
    calvingDifficulty: "ASSISTED",
    healthStatus: "HEALTHY",
    notes: "Required minor assistance, both doing well",
  },
  {
    id: "calv-003",
    motherId: "liv-001",
    calvingDate: new Date("2024-03-22"),
    breedingDate: new Date("2023-06-15"),
    bullName: "Previous bull - sold",
    calfGender: "MALE",
    calfWeight: 35,
    calvingDifficulty: "EASY",
    healthStatus: "HEALTHY",
    notes: "Calf sold at 6 months for ₦180,000",
  },
];

// Mock Health Records
export const mockHealthRecords: HealthRecord[] = [
  {
    id: "health-001",
    livestockId: "liv-001",
    date: new Date("2026-04-10"),
    type: "VACCINATION",
    description: "FMD Vaccination",
    medication: "Foot and Mouth Disease Vaccine",
    dosage: "2ml IM",
    veterinarian: "Dr. Adeyemi",
    cost: 3500,
    nextDueDate: new Date("2026-10-10"),
  },
  {
    id: "health-002",
    livestockId: "liv-001",
    date: new Date("2026-03-15"),
    type: "DEWORMING",
    description: "Routine deworming",
    medication: "Ivermectin",
    dosage: "10ml oral",
    cost: 2000,
    nextDueDate: new Date("2026-06-15"),
  },
  {
    id: "health-003",
    livestockId: "liv-003",
    date: new Date("2026-05-01"),
    type: "CHECKUP",
    description: "Routine health checkup",
    veterinarian: "Dr. Adeyemi",
    cost: 5000,
    notes: "All vitals normal, good health",
  },
];

// Mock Weight Records
export const mockWeightRecords: WeightRecord[] = [
  {
    id: "weight-001",
    livestockId: "liv-004",
    date: new Date("2026-05-15"),
    weight: 85,
    bodyConditionScore: 4,
    notes: "Growing well",
  },
  {
    id: "weight-002",
    livestockId: "liv-004",
    date: new Date("2026-04-15"),
    weight: 72,
    bodyConditionScore: 4,
  },
  {
    id: "weight-003",
    livestockId: "liv-004",
    date: new Date("2026-03-15"),
    weight: 58,
    bodyConditionScore: 3,
  },
  {
    id: "weight-004",
    livestockId: "liv-008",
    date: new Date("2026-05-15"),
    weight: 65,
    bodyConditionScore: 4,
  },
];

// Helper function to calculate age
export function calculateAge(dateOfBirth: Date): { years: number; months: number; days: number } {
  const now = new Date();
  const birth = new Date(dateOfBirth);

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    months--;
    const lastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += lastMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  return { years, months, days };
}

// Helper function to get total milk production for an animal
export function getTotalMilkProduction(livestockId: string, days: number = 30): number {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  return mockMilkRecords
    .filter(
      (record) =>
        record.livestockId === livestockId &&
        record.date >= cutoffDate
    )
    .reduce((sum, record) => sum + record.totalYield, 0);
}

// Helper function to get total calves for a mother
export function getTotalCalves(motherId: string): number {
  return mockCalvingRecords.filter((record) => record.motherId === motherId).length;
}

// Helper function to get children of an animal
export function getOffspring(parentId: string): Livestock[] {
  return mockLivestock.filter(
    (animal) => animal.motherId === parentId || animal.fatherId === parentId
  );
}
