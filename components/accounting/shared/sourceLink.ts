// Maps a journal's sourceKey to the operational page that produced it, so
// every ledger figure can be traced back to its source record.

import type { JournalSource } from "@/lib/accounting/types";

export interface SourceLink {
  /** Short human label, e.g. "Sale record" */
  label: string;
  href: string;
}

/** Friendly labels for journal sources (filters, badges). */
export const SOURCE_LABELS: Record<JournalSource, string> = {
  MANUAL: "Manual",
  OPENING: "Opening balances",
  SALE: "Sale",
  RECEIPT: "Receipt",
  ORDER: "Order",
  PURCHASE: "Purchase",
  PAYMENT: "Payment",
  FEED: "Feed used",
  CONSUMABLES: "Supplies used",
  STOCK_COUNT: "Stock count",
  INVENTORY_ADJUSTMENT: "Inventory adjustment",
  DEPRECIATION: "Depreciation",
  FAIR_VALUE: "Fair value (IAS 41)",
  ECL: "Expected credit losses",
  REVERSAL: "Reversal",
};

/** Sources a user may reverse by hand. Everything else must be changed at the source record. */
export const REVERSIBLE_SOURCES: JournalSource[] = ["MANUAL", "FAIR_VALUE", "ECL"];

/** True when the entry can be reversed from the journal (mirrors the rule in lib/accounting/actions.ts). */
export function canReverseByHand(entry: { source: JournalSource; sourceKey?: string; reversedBy?: string; reversalOf?: string }) {
  if (entry.reversedBy || entry.reversalOf) return false;
  if (entry.source === "FAIR_VALUE" || entry.source === "ECL") return true;
  return entry.source === "MANUAL" && (!entry.sourceKey || entry.sourceKey.startsWith("manual"));
}

/** sourceKey → link to the operational page, or null when there is nothing to link to. */
export function sourceLink(sourceKey: string | undefined | null): SourceLink | null {
  if (!sourceKey) return null;
  const [kind] = sourceKey.split(":");
  switch (kind) {
    case "sale":
      return { label: sourceKey.endsWith(":receipt") ? "Sale receipt" : "Sale record", href: "/sales" };
    case "order":
      return { label: sourceKey.endsWith(":receipt") ? "Order payment" : "Customer order", href: "/orders" };
    case "purchase":
      return { label: sourceKey.endsWith(":payment") ? "Supplier payment" : "Purchase record", href: "/procurement" };
    case "feed":
      return { label: "Daily log — feed", href: "/daily-log" };
    case "usage":
      return { label: "Daily log — supplies", href: "/daily-log" };
    case "count":
      return { label: "Stock count", href: "/reconciliation" };
    case "inv-adjust":
      return { label: "Stock register", href: "/inventory" };
    case "dep":
      return { label: "Fixed-asset register", href: "/accounting/assets" };
    case "fv":
      return { label: "Biological asset measurement", href: "/accounting/assets" };
    case "ecl":
      return { label: "Expected credit losses", href: "/accounting/receivables" };
    case "manual":
      return sourceKey.startsWith("manual:asset:") || sourceKey.startsWith("manual:disposal:")
        ? { label: "Fixed-asset register", href: "/accounting/assets" }
        : null;
    case "hist":
      return { label: "Historical import", href: "/inventory" };
    default:
      return null;
  }
}

/** Link to an account's general ledger. */
export function accountHref(code: string) {
  return `/accounting/accounts/${encodeURIComponent(code)}`;
}
