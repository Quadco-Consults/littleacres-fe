"use client";

import { AlarmClock, CalendarClock, Clock, Hourglass, type LucideIcon } from "lucide-react";
import { KpiCard, KpiGrid, type Tone } from "@/components/shared/Page";
import { formatKobo } from "@/lib/format";
import { AGE_BUCKET_LABELS, type AgeBucket, type OpenItem } from "@/lib/accounting/valuation";

export const BUCKETS: AgeBucket[] = ["current", "d30", "d60", "d90"];

export const BUCKET_BADGE: Record<AgeBucket, "success" | "info" | "warning" | "danger"> = {
  current: "success",
  d30: "info",
  d60: "warning",
  d90: "danger",
};

const BUCKET_TONE: Record<AgeBucket, Tone> = { current: "primary", d30: "info", d60: "warning", d90: "danger" };
const BUCKET_BAR: Record<AgeBucket, string> = { current: "bg-success", d30: "bg-info", d60: "bg-warning", d90: "bg-danger" };
const BUCKET_ICON: Record<AgeBucket, LucideIcon> = { current: Clock, d30: CalendarClock, d60: Hourglass, d90: AlarmClock };

export function bucketTotals(items: OpenItem[]) {
  const out = Object.fromEntries(BUCKETS.map((b) => [b, { amount: 0, count: 0 }])) as Record<AgeBucket, { amount: number; count: number }>;
  for (const i of items) {
    out[i.bucket].amount += i.amount;
    out[i.bucket].count += 1;
  }
  return out;
}

export function AgeingSummary({ items, noun }: { items: OpenItem[]; noun: string }) {
  const totals = bucketTotals(items);
  const grand = items.reduce((t, i) => t + i.amount, 0);
  const pct = (v: number) => (grand ? (v / grand) * 100 : 0);
  const summary = BUCKETS.map((b) => `${AGE_BUCKET_LABELS[b]}: ${formatKobo(totals[b].amount, { decimals: 0 })} (${pct(totals[b].amount).toFixed(0)}%)`).join("; ");

  return (
    <div className="space-y-4">
      <KpiGrid>
        {BUCKETS.map((b) => (
          <KpiCard
            key={b}
            label={AGE_BUCKET_LABELS[b]}
            value={formatKobo(totals[b].amount, { decimals: 0 })}
            icon={BUCKET_ICON[b]}
            tone={BUCKET_TONE[b]}
            hint={`${totals[b].count} ${totals[b].count === 1 ? "item" : "items"} · ${pct(totals[b].amount).toFixed(0)}%`}
          />
        ))}
      </KpiGrid>

      <div className="rounded-xl border bg-card p-4 shadow-xs">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-foreground">Ageing profile</span>
          <span className="tabular text-muted-foreground">
            Total {noun} <span className="font-semibold text-foreground">{formatKobo(grand)}</span>
          </span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`Ageing profile. ${summary}`}>
          {grand > 0 &&
            BUCKETS.map((b) =>
              totals[b].amount > 0 ? <div key={b} className={BUCKET_BAR[b]} style={{ width: `${pct(totals[b].amount)}%` }} /> : null
            )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {BUCKETS.map((b) => (
            <li key={b} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${BUCKET_BAR[b]}`} aria-hidden />
              {AGE_BUCKET_LABELS[b]} <span className="tabular">{pct(totals[b].amount).toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
