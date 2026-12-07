import { format as dfFormat, isValid, parseISO } from "date-fns";

/** ₦12,500 — whole naira by default, pass `decimals` for kobo. */
export function formatCurrency(amount: number, decimals = 0): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(amount) ? amount : 0);
}

/** ₦16M / ₦850K — for KPI tiles and chart axes. */
export function formatCompactCurrency(amount: number): string {
  return (
    "₦" +
    new Intl.NumberFormat("en-NG", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount)
  );
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${formatNumber(value, decimals)}%`;
}

function toDate(value: Date | string): Date | null {
  const d = typeof value === "string" ? parseISO(value) : value;
  return isValid(d) ? d : null;
}

/** House style: 09-May-2026 */
export function formatDate(value: Date | string): string {
  const d = toDate(value);
  return d ? dfFormat(d, "dd-MMM-yyyy") : "—";
}

export function formatShortDate(value: Date | string): string {
  const d = toDate(value);
  return d ? dfFormat(d, "dd MMM") : "—";
}

/** yyyy-MM-dd, the value format of <input type="date"> and of daily-log keys. */
export function toDateKey(value: Date = new Date()): string {
  return dfFormat(value, "yyyy-MM-dd");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]!.toUpperCase())
    .join("");
}

/**
 * Ledger amounts are kobo. Accounting style: ₦1,234,567.89, negatives in
 * brackets — (₦1,234.00) — and zero as an en dash in statements.
 */
export function formatKobo(kobo: number, opts: { decimals?: 0 | 2; dashZero?: boolean; symbol?: boolean } = {}): string {
  const { decimals = 2, dashZero = false, symbol = true } = opts;
  if (dashZero && kobo === 0) return "–";
  const abs = new Intl.NumberFormat("en-NG", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Math.abs(kobo) / 100);
  const s = `${symbol ? "₦" : ""}${abs}`;
  return kobo < 0 ? `(${s})` : s;
}
