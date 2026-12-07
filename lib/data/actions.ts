"use client";

// Write operations that touch more than one collection. Keeping them here
// means the side effects (bird counts, stock levels) stay consistent no
// matter which screen records the data.

import { getDB, newId, updateDB } from "@/lib/store";
import type {
  Batch,
  DailyLog,
  FarmDB,
  InventoryItem,
  ItemUsage,
  Role,
  Session,
} from "./types";

// ---------------------------------------------------------------- session

export function signIn(input: { name: string; email: string; role: Role }): Session {
  const session: Session = {
    id: newId("user"),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: input.role,
    signedInAt: new Date().toISOString(),
  };
  updateDB((db) => ({ ...db, session }));
  return session;
}

export function signOut() {
  updateDB((db) => ({ ...db, session: null }));
}

// ------------------------------------------------------------- daily log

export interface BatchEntry {
  batchId: string;
  mortality: number;
  feedKg: number;
  eggsCollected: number;
  observations?: string;
}

/** Inventory item that feeds a batch: the FEED item named after its type (Layer / Broiler). */
export function feedItemFor(batch: Pick<Batch, "type">, inventory: InventoryItem[]) {
  const word = batch.type === "LAYER" ? "layer" : "broiler";
  return (
    inventory.find((i) => i.category === "FEED" && i.item.toLowerCase().includes(word)) ??
    inventory.find((i) => i.category === "FEED")
  );
}

function adjustStock(inventory: InventoryItem[], itemId: string, delta: number): InventoryItem[] {
  if (!delta) return inventory;
  return inventory.map((i) => {
    if (i.id !== itemId) return i;
    const currentStock = Math.max(0, +(i.currentStock + delta).toFixed(2));
    return { ...i, currentStock, totalValue: Math.round(currentStock * i.unitCost) };
  });
}

export interface SaveDayResult {
  batchesUpdated: number;
  totalMortality: number;
  totalFeedKg: number;
  totalEggs: number;
}

/**
 * Upsert the logbook for one day. Re-saving a day applies only the
 * difference, so editing a past entry never double-counts deaths or feed.
 */
export function saveDay(input: {
  date: string;
  entries: BatchEntry[];
  itemUsage: ItemUsage[];
  observations: string;
}): SaveDayResult {
  const result: SaveDayResult = { batchesUpdated: 0, totalMortality: 0, totalFeedKg: 0, totalEggs: 0 };

  updateDB((db) => {
    const recordedBy = db.session?.name ?? "Unknown";
    const kgPerBag = db.settings.kgPerBag || 25;
    let { batches, inventory, dailyLogs } = db;

    for (const entry of input.entries) {
      const batch = batches.find((b) => b.id === entry.batchId);
      if (!batch) continue;
      const existing = dailyLogs.find((l) => l.batchId === entry.batchId && l.date === input.date);
      const isEmpty = !entry.mortality && !entry.feedKg && !entry.eggsCollected && !entry.observations;
      if (isEmpty && !existing) continue;

      const dMortality = entry.mortality - (existing?.mortality ?? 0);
      const dFeedKg = entry.feedKg - (existing?.feedKg ?? 0);

      if (dMortality) {
        batches = batches.map((b) =>
          b.id === batch.id
            ? { ...b, currentCount: Math.max(0, b.currentCount - dMortality), updatedAt: new Date() }
            : b
        );
      }
      const feedItem = feedItemFor(batch, inventory);
      if (feedItem && dFeedKg) inventory = adjustStock(inventory, feedItem.id, -dFeedKg / kgPerBag);

      const log: DailyLog = {
        id: existing?.id ?? newId("log"),
        batchId: entry.batchId,
        date: input.date,
        mortality: entry.mortality,
        feedKg: entry.feedKg,
        eggsCollected: entry.eggsCollected,
        observations: entry.observations ?? "",
        recordedBy,
        createdAt: existing?.createdAt ?? new Date(),
      };
      dailyLogs = existing ? dailyLogs.map((l) => (l.id === existing.id ? log : l)) : [...dailyLogs, log];

      result.batchesUpdated++;
      result.totalMortality += entry.mortality;
      result.totalFeedKg += entry.feedKg;
      result.totalEggs += entry.eggsCollected;
    }

    // Consumables: apply the difference against whatever was saved for this day before.
    const previousDay = db.farmDayLogs.find((d) => d.date === input.date);
    const usage = input.itemUsage.filter((u) => u.itemId && u.quantity > 0);
    const deltas = new Map<string, number>();
    previousDay?.itemUsage.forEach((u) => deltas.set(u.itemId, (deltas.get(u.itemId) ?? 0) + u.quantity));
    usage.forEach((u) => deltas.set(u.itemId, (deltas.get(u.itemId) ?? 0) - u.quantity));
    deltas.forEach((delta, itemId) => {
      inventory = adjustStock(inventory, itemId, delta);
    });

    const farmDayLogs =
      usage.length || input.observations.trim() || previousDay
        ? [
            ...db.farmDayLogs.filter((d) => d.date !== input.date),
            {
              id: previousDay?.id ?? newId("day"),
              date: input.date,
              itemUsage: usage,
              observations: input.observations,
              recordedBy,
              updatedAt: new Date(),
            },
          ]
        : db.farmDayLogs;

    return { ...db, batches, inventory, dailyLogs, farmDayLogs } satisfies FarmDB;
  });

  return result;
}

export function logsForDate(date: string): DailyLog[] {
  return getDB().dailyLogs.filter((l) => l.date === date);
}
