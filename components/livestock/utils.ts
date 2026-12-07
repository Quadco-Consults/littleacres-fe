// Pure helpers for the livestock screens. They take store collections as
// input (unlike lib/mockLivestock helpers, which read the static mock arrays).

import type {
  CalvingRecord,
  HealthRecord,
  Livestock,
  MilkRecord,
  WeightRecord,
} from "@/lib/data/types";

type BadgeTone = "success" | "warning" | "info" | "danger" | "harvest" | "neutral";

export type LivestockType = Livestock["type"];
export type Gender = Livestock["gender"];
export type AnimalStatus = Livestock["status"];
export type AcquisitionMethod = Livestock["acquisitionMethod"];

export const TYPE_LABELS: Record<LivestockType, string> = {
  CATTLE: "Cattle",
  GOAT: "Goat",
  SHEEP: "Sheep",
};

export const GENDER_LABELS: Record<Gender, string> = {
  COW: "Cow",
  BULL: "Bull",
  HEIFER: "Heifer",
  STEER: "Steer",
  CALF: "Calf",
  BUCK: "Buck",
  DOE: "Doe",
  RAM: "Ram",
  EWE: "Ewe",
};

export const GENDERS_BY_TYPE: Record<LivestockType, Gender[]> = {
  CATTLE: ["COW", "BULL", "HEIFER", "STEER", "CALF"],
  GOAT: ["BUCK", "DOE"],
  SHEEP: ["RAM", "EWE"],
};

export const FEMALE_GENDERS: Gender[] = ["COW", "HEIFER", "DOE", "EWE"];
export const MALE_GENDERS: Gender[] = ["BULL", "BUCK", "RAM"];

export const STATUS_LABELS: Record<AnimalStatus, string> = {
  ACTIVE: "Active",
  SOLD: "Sold",
  DECEASED: "Deceased",
  TRANSFERRED: "Transferred",
};

export const STATUS_TONE: Record<AnimalStatus, BadgeTone> = {
  ACTIVE: "success",
  SOLD: "info",
  DECEASED: "danger",
  TRANSFERRED: "neutral",
};

export const ACQUISITION_LABELS: Record<AcquisitionMethod, string> = {
  PURCHASED: "Purchased",
  BORN_ON_FARM: "Born on farm",
  DONATED: "Donated",
  INHERITED: "Inherited",
};

export const QUALITY_LABELS: Record<MilkRecord["quality"], string> = {
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
  POOR: "Poor",
};

export const QUALITY_TONE: Record<MilkRecord["quality"], BadgeTone> = {
  EXCELLENT: "success",
  GOOD: "info",
  FAIR: "warning",
  POOR: "danger",
};

export const DIFFICULTY_LABELS: Record<CalvingRecord["calvingDifficulty"], string> = {
  EASY: "Easy",
  ASSISTED: "Assisted",
  DIFFICULT: "Difficult",
  CESAREAN: "Caesarean",
};

export const DIFFICULTY_TONE: Record<CalvingRecord["calvingDifficulty"], BadgeTone> = {
  EASY: "success",
  ASSISTED: "warning",
  DIFFICULT: "danger",
  CESAREAN: "danger",
};

export const CALVING_HEALTH_LABELS: Record<CalvingRecord["healthStatus"], string> = {
  HEALTHY: "Healthy",
  COMPLICATIONS: "Complications",
  DECEASED: "Deceased",
};

export const CALVING_HEALTH_TONE: Record<CalvingRecord["healthStatus"], BadgeTone> = {
  HEALTHY: "success",
  COMPLICATIONS: "warning",
  DECEASED: "danger",
};

export const CALF_GENDER_LABELS: Record<NonNullable<CalvingRecord["calfGender"]>, string> = {
  FEMALE: "Female",
  MALE: "Male",
};

export const HEALTH_TYPE_LABELS: Record<HealthRecord["type"], string> = {
  VACCINATION: "Vaccination",
  DEWORMING: "Deworming",
  TREATMENT: "Treatment",
  VET_VISIT: "Vet visit",
  CHECKUP: "Check-up",
};

export const HEALTH_TYPE_TONE: Record<HealthRecord["type"], BadgeTone> = {
  VACCINATION: "info",
  DEWORMING: "harvest",
  TREATMENT: "warning",
  VET_VISIT: "neutral",
  CHECKUP: "success",
};

/** "Bella" or the tag when unnamed. */
export function displayName(animal: Pick<Livestock, "name" | "tagNumber">): string {
  return animal.name || animal.tagNumber;
}

/** Cows produce milk and calve: they get the dairy tabs. */
export function isDairyCow(animal: Pick<Livestock, "type" | "gender">): boolean {
  return animal.type === "CATTLE" && animal.gender === "COW";
}

export function calculateAge(dateOfBirth: Date, now: Date = new Date()) {
  const birth = new Date(dateOfBirth);
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();
  if (days < 0) {
    months--;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years: Math.max(0, years), months: Math.max(0, months), days: Math.max(0, days) };
}

/** Compact age: "4y 2m" for adults, "3m 12d" for young stock. */
export function ageLabel(dateOfBirth: Date): string {
  const { years, months, days } = calculateAge(dateOfBirth);
  return years > 0 ? `${years}y ${months}m` : `${months}m ${days}d`;
}

/** Parse an <input type="date"> value as local midnight (not UTC). */
export function fromDateKey(key: string): Date {
  return new Date(`${key}T00:00:00`);
}

function daysAgo(days: number, now = new Date()): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d;
}

/** Litres produced by one animal over the last `days` days (today included). */
export function milkTotal(records: MilkRecord[], livestockId: string, days: number): number {
  const cutoff = daysAgo(days);
  return records
    .filter((r) => r.livestockId === livestockId && new Date(r.date) >= cutoff)
    .reduce((sum, r) => sum + r.totalYield, 0);
}

export function calvesCount(records: CalvingRecord[], motherId: string): number {
  return records.filter((r) => r.motherId === motherId).length;
}

export function offspringOf(livestock: Livestock[], parentId: string): Livestock[] {
  return livestock.filter((a) => a.motherId === parentId || a.fatherId === parentId);
}

export function byDateDesc<T>(get: (item: T) => Date) {
  return (a: T, b: T) => new Date(get(b)).getTime() - new Date(get(a)).getTime();
}

/** Weight of the most recent weighing, or undefined when none remain. */
export function latestWeight(records: WeightRecord[], livestockId: string): number | undefined {
  const mine = records.filter((r) => r.livestockId === livestockId).sort(byDateDesc((r) => r.date));
  return mine[0]?.weight;
}

/** Parse an optional numeric input: "" → undefined, invalid → NaN. */
export function optionalNumber(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}
