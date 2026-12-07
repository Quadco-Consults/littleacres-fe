import { cn } from "@/lib/utils";
import { formatKobo } from "@/lib/format";

export type MoneyTone = "default" | "muted" | "positive" | "negative" | "auto";

const TONES: Record<Exclude<MoneyTone, "auto">, string> = {
  default: "",
  muted: "text-muted-foreground",
  positive: "text-success",
  negative: "text-danger",
};

/**
 * Ledger amount in kobo, accounting style: tabular, right-aligned, negatives
 * in brackets. `tone="auto"` colours negatives red (the brackets still carry
 * the meaning without colour).
 */
export function Money({
  kobo,
  decimals = 2,
  dashZero = false,
  symbol = true,
  tone = "default",
  className,
}: {
  kobo: number;
  decimals?: 0 | 2;
  dashZero?: boolean;
  symbol?: boolean;
  tone?: MoneyTone;
  className?: string;
}) {
  const resolved = tone === "auto" ? (kobo < 0 ? "negative" : "default") : tone;
  return (
    <span className={cn("tabular block text-right whitespace-nowrap", TONES[resolved], className)}>
      {formatKobo(kobo, { decimals, dashZero, symbol })}
    </span>
  );
}
