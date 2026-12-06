// Pure, testable farm metrics. Formulas follow the PRD (see CLAUDE.md).

import { addDays, differenceInCalendarDays, differenceInDays, isSameMonth, parseISO, startOfDay, subMonths } from "date-fns";
import { toDateKey } from "@/lib/format";
import type { Batch, DailyLog, FarmSettings, InventoryItem, ProcurementItem, Sale, Vaccination } from "./types";

export function batchAge(arrivalDate: Date, on: Date = new Date()) {
  const totalDays = Math.max(0, differenceInDays(on, arrivalDate));
  return { weeks: Math.floor(totalDays / 7), days: totalDays % 7, totalDays };
}

export function isLaying(batch: Batch, settings: Pick<FarmSettings, "layerMaturityWeeks">, on = new Date()) {
  return batch.type === "LAYER" && batchAge(batch.arrivalDate, on).weeks >= settings.layerMaturityWeeks;
}

/** Cumulative mortality % = deaths ÷ initial count × 100 */
export function cumulativeMortalityPercent(batch: Batch) {
  if (!batch.initialCount) return 0;
  return ((batch.initialCount - batch.currentCount) / batch.initialCount) * 100;
}

/** HDP% = eggs ÷ hens present × 100 */
export function hdpPercent(eggs: number, hens: number) {
  return hens > 0 ? (eggs / hens) * 100 : 0;
}

/** Feed per bird in grams = feed kg × 1000 ÷ birds */
export function feedPerBirdGrams(feedKg: number, birds: number) {
  return birds > 0 ? (feedKg * 1000) / birds : 0;
}

export function feedCost(feedKg: number, settings: Pick<FarmSettings, "kgPerBag" | "feedPricePerBag">) {
  return (feedKg / (settings.kgPerBag || 25)) * settings.feedPricePerBag;
}

export function activeBatches(batches: Batch[]) {
  return batches.filter((b) => b.status === "ACTIVE");
}

export interface DayTotals {
  date: string;
  eggs: number;
  mortality: number;
  feedKg: number;
}

/** Totals per day for the last `days` days (oldest first), zero-filled. */
export function dailyTotals(logs: DailyLog[], days: number, today = new Date()): DayTotals[] {
  const start = startOfDay(addDays(today, -(days - 1)));
  const rows: DayTotals[] = Array.from({ length: days }, (_, i) => ({
    date: toDateKey(addDays(start, i)),
    eggs: 0,
    mortality: 0,
    feedKg: 0,
  }));
  const index = new Map(rows.map((r, i) => [r.date, i]));
  for (const log of logs) {
    const i = index.get(log.date);
    if (i === undefined) continue;
    rows[i]!.eggs += log.eggsCollected;
    rows[i]!.mortality += log.mortality;
    rows[i]!.feedKg += log.feedKg;
  }
  return rows;
}

/** The most recent day that has any log entries (today if logged, else yesterday, …). */
export function latestLoggedDate(logs: DailyLog[]): string | null {
  let latest: string | null = null;
  for (const l of logs) if (!latest || l.date > latest) latest = l.date;
  return latest;
}

export function lowStockItems(inventory: InventoryItem[]) {
  return inventory.filter((i) => i.currentStock <= i.reorderLevel);
}

export function vaccinationStatus(v: Vaccination, today = new Date()): Vaccination["status"] {
  if (v.administeredDate || v.status === "COMPLETED") return "COMPLETED";
  return differenceInCalendarDays(parseISO(v.scheduledDate), today) < 0 ? "OVERDUE" : "UPCOMING";
}

export function dueVaccinations(vaccinations: Vaccination[], withinDays = 7, today = new Date()) {
  return vaccinations
    .map((v) => ({ ...v, status: vaccinationStatus(v, today) }))
    .filter(
      (v) =>
        v.status === "OVERDUE" ||
        (v.status === "UPCOMING" && differenceInCalendarDays(parseISO(v.scheduledDate), today) <= withinDays)
    )
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

export function monthTotals(sales: Sale[], procurement: ProcurementItem[], month = new Date()) {
  const revenue = sales.filter((s) => isSameMonth(s.date, month)).reduce((t, s) => t + s.totalAmount, 0);
  const expenses = procurement
    .filter((p) => isSameMonth(p.date, month) && p.status !== "CANCELLED")
    .reduce((t, p) => t + p.totalAmount, 0);
  return { revenue, expenses, profit: revenue - expenses };
}

export function monthlySeries(sales: Sale[], procurement: ProcurementItem[], months = 6, today = new Date()) {
  return Array.from({ length: months }, (_, i) => {
    const month = subMonths(today, months - 1 - i);
    const t = monthTotals(sales, procurement, month);
    return { month: month.toLocaleString("en-NG", { month: "short" }), ...t };
  });
}

/** % change helper that never divides by zero. */
export function percentChange(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}
