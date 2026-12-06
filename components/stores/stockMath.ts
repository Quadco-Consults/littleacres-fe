import type { InventoryItem, ProcurementItem } from "@/lib/data/types";

/** Round to 2dp so fractional units (e.g. litres) don't drift into float noise. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Return the item with a new stock level and its totalValue recomputed (stock × unitCost). */
export function withStock(item: InventoryItem, currentStock: number, patch: Partial<InventoryItem> = {}): InventoryItem {
  const next = { ...item, ...patch, currentStock: round2(Math.max(0, currentStock)) };
  return { ...next, totalValue: round2(next.currentStock * next.unitCost) };
}

/** Keep totalValue in sync after any edit. */
export function syncValue(item: InventoryItem): InventoryItem {
  return { ...item, totalValue: round2(item.currentStock * item.unitCost) };
}

export type StockLevel = "OUT" | "LOW" | "OK";

export function stockLevel(item: Pick<InventoryItem, "currentStock" | "reorderLevel">): StockLevel {
  if (item.currentStock <= 0) return "OUT";
  if (item.currentStock <= item.reorderLevel) return "LOW";
  return "OK";
}

function tokens(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .replace(/[()[\],/-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1)
  );
}

function similarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  ta.forEach((t) => {
    if (tb.has(t)) shared += 1;
  });
  return shared / (ta.size + tb.size - shared);
}

/**
 * Find the inventory item a procurement line should restock:
 * exact name (case-insensitive) first, else the closest name in the same category.
 */
export function matchInventoryItem(
  line: Pick<ProcurementItem, "item" | "category">,
  inventory: InventoryItem[]
): InventoryItem | null {
  const name = line.item.trim().toLowerCase();
  const exact = inventory.find((i) => i.item.trim().toLowerCase() === name);
  if (exact) return exact;
  let best: InventoryItem | null = null;
  let bestScore = 0;
  for (const i of inventory) {
    if (i.category.toUpperCase() !== line.category.toUpperCase()) continue;
    const score = similarity(i.item, line.item);
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  }
  return bestScore >= 0.4 ? best : null;
}
