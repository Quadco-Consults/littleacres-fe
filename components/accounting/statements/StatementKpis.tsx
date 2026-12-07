import { formatCompactCurrency, formatPercent } from "@/lib/format";
import type { FinancialPosition, ProfitOrLoss } from "@/lib/accounting/reports";
import { cn } from "@/lib/utils";

interface Kpi {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "danger";
}

const naira = (kobo: number) => (kobo < 0 ? `(${formatCompactCurrency(-kobo / 100)})` : formatCompactCurrency(kobo / 100));

function Strip({ items, label }: { items: Kpi[]; label: string }) {
  return (
    <dl aria-label={label} className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 print:hidden">
      {items.map((k) => (
        <div key={k.label} className="rounded-lg border bg-card px-3 py-2.5">
          <dt className="text-xs font-medium text-muted-foreground">{k.label}</dt>
          <dd className={cn("tabular mt-0.5 text-lg font-semibold tracking-tight", k.tone === "danger" ? "text-danger" : "text-foreground")}>
            {k.value}
          </dd>
          {k.hint && <dd className="truncate text-xs text-muted-foreground">{k.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

const vs = (prev: number | undefined, fmt: (n: number) => string) => (prev === undefined ? undefined : `Prior: ${fmt(prev)}`);

export function ProfitKpis({ cur, prev }: { cur: ProfitOrLoss; prev?: ProfitOrLoss }) {
  const margin = (r: ProfitOrLoss) => (r.revenue.total ? (r.grossProfit / r.revenue.total) * 100 : 0);
  return (
    <Strip
      label="Profit or loss highlights"
      items={[
        { label: "Revenue", value: naira(cur.revenue.total), hint: vs(prev?.revenue.total, naira) },
        {
          label: "Gross margin",
          value: cur.revenue.total ? formatPercent(margin(cur)) : "–",
          hint: prev ? `Prior: ${prev.revenue.total ? formatPercent(margin(prev)) : "–"}` : undefined,
          tone: margin(cur) < 0 ? "danger" : "default",
        },
        { label: "Profit for the period", value: naira(cur.profit), hint: vs(prev?.profit, naira), tone: cur.profit < 0 ? "danger" : "default" },
        { label: "Fair value gain/(loss)", value: naira(cur.fairValue.total), hint: "IAS 41, non-cash" },
      ]}
    />
  );
}

export function PositionKpis({ cur }: { cur: FinancialPosition }) {
  const borrowings =
    cur.nonCurrentLiabilities.reduce((t, s) => t + (s.key.startsWith("BORROWINGS") ? s.total : 0), 0) +
    cur.currentLiabilities.reduce((t, s) => t + (s.key.startsWith("BORROWINGS") ? s.total : 0), 0);
  const nca = cur.totalCurrentAssets - cur.totalCurrentLiabilities;
  const gearing = cur.totalEquity > 0 ? (borrowings / cur.totalEquity) * 100 : null;
  const currentRatio = cur.totalCurrentLiabilities ? cur.totalCurrentAssets / cur.totalCurrentLiabilities : null;
  return (
    <Strip
      label="Financial position highlights"
      items={[
        { label: "Total assets", value: naira(cur.totalAssets) },
        { label: "Net current assets", value: naira(nca), tone: nca < 0 ? "danger" : "default" },
        { label: "Gearing", value: gearing === null ? "n/a" : formatPercent(gearing), hint: "Borrowings ÷ equity" },
        { label: "Current ratio", value: currentRatio === null ? "n/a" : `${currentRatio.toFixed(2)}×`, hint: "Current assets ÷ current liabilities" },
      ]}
    />
  );
}
