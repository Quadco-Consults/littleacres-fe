import { Badge } from "@/components/ui/badge";
import type { JournalSource } from "@/lib/accounting/types";
import { SOURCE_LABELS } from "./sourceLink";

type Variant = "success" | "warning" | "info" | "danger" | "harvest" | "neutral" | "secondary";

const VARIANT: Record<JournalSource, Variant> = {
  MANUAL: "secondary",
  OPENING: "neutral",
  SALE: "success",
  RECEIPT: "success",
  ORDER: "success",
  PURCHASE: "harvest",
  PAYMENT: "harvest",
  FEED: "info",
  CONSUMABLES: "info",
  STOCK_COUNT: "info",
  INVENTORY_ADJUSTMENT: "warning",
  DEPRECIATION: "neutral",
  FAIR_VALUE: "harvest",
  ECL: "warning",
  REVERSAL: "danger",
};

/** Journal source label as a badge (text always present, colour is secondary). */
export function SourceBadge({ source, className }: { source: JournalSource; className?: string }) {
  return (
    <Badge variant={VARIANT[source]} className={className}>
      {SOURCE_LABELS[source]}
    </Badge>
  );
}
