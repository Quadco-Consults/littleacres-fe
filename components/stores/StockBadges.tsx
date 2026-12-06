import { AlertTriangle, CheckCircle2, Minus, TrendingDown, TrendingUp, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { InventoryItem } from "@/lib/data/types";
import { stockLevel } from "./stockMath";

export function StockLevelBadge({ item }: { item: Pick<InventoryItem, "currentStock" | "reorderLevel"> }) {
  const level = stockLevel(item);
  if (level === "OUT")
    return (
      <Badge variant="danger">
        <XCircle aria-hidden />
        Out of stock
      </Badge>
    );
  if (level === "LOW")
    return (
      <Badge variant="warning">
        <AlertTriangle aria-hidden />
        Low stock
      </Badge>
    );
  return (
    <Badge variant="success">
      <CheckCircle2 aria-hidden />
      In stock
    </Badge>
  );
}

function signed(n: number, decimals = 0): string {
  if (n === 0) return "0";
  return `${n > 0 ? "+" : "−"}${formatNumber(Math.abs(n), decimals)}`;
}

export function signedCurrency(n: number): string {
  if (n === 0) return formatCurrency(0);
  return `${n > 0 ? "+" : "−"}${formatCurrency(Math.abs(n))}`;
}

function decimalsFor(n: number) {
  return Number.isInteger(n) ? 0 : 2;
}

/**
 * Variance in units and naira, never colour-only:
 * "−17 birds · −₦85,000 · Shortage".
 */
export function VarianceDisplay({
  units,
  unit,
  value,
  className,
  size = "default",
}: {
  units: number;
  unit?: string;
  value: number;
  className?: string;
  size?: "default" | "lg";
}) {
  const tone = units < 0 ? "text-danger" : units > 0 ? "text-success" : "text-muted-foreground";
  const Icon = units < 0 ? TrendingDown : units > 0 ? TrendingUp : Minus;
  const label = units < 0 ? "Shortage" : units > 0 ? "Surplus" : "Matches";
  return (
    <div className={cn("tabular inline-flex flex-col items-end gap-0.5", tone, className)}>
      <span className={cn("inline-flex items-center gap-1 font-semibold", size === "lg" ? "text-lg" : "text-sm")}>
        <Icon className="size-4" aria-hidden />
        {signed(units, decimalsFor(units))}
        {unit ? ` ${unit}` : ""}
      </span>
      <span className="text-xs font-medium">
        {units === 0 ? label : `${signedCurrency(value)} · ${label}`}
      </span>
    </div>
  );
}

/** Badge summarising a count's net value: shortage / surplus / balanced. */
export function NetVarianceBadge({ value }: { value: number }) {
  if (value < 0)
    return (
      <Badge variant="danger">
        <TrendingDown aria-hidden />
        Shortage {signedCurrency(value)}
      </Badge>
    );
  if (value > 0)
    return (
      <Badge variant="success">
        <TrendingUp aria-hidden />
        Surplus {signedCurrency(value)}
      </Badge>
    );
  return (
    <Badge variant="neutral">
      <CheckCircle2 aria-hidden />
      Balanced
    </Badge>
  );
}
