"use client";

import type { CSSProperties, ReactNode } from "react";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/Page";
import { formatDate, formatShortDate } from "@/lib/format";

/** Shared Recharts styling so every chart uses the design tokens. */
export const CHART = {
  grid: { stroke: "var(--border)", strokeDasharray: "3 3", vertical: false },
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
  axisLabel: { fill: "var(--muted-foreground)", fontSize: 12 },
  tooltip: {
    backgroundColor: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--foreground)",
    fontSize: 12,
  } satisfies CSSProperties,
  tooltipLabel: { color: "var(--foreground)", fontWeight: 600 } satisfies CSSProperties,
  legend: { fontSize: 12, color: "var(--muted-foreground)" } satisfies CSSProperties,
  cursor: { fill: "var(--muted)", opacity: 0.6 },
} as const;

/** X-axis tick for yyyy-MM-dd keys: "07 Dec". */
export const dayTick = (value: string) => formatShortDate(value);
/** Tooltip label for yyyy-MM-dd keys: "07-Dec-2026". */
export const dayLabel = (value: unknown) => (typeof value === "string" ? formatDate(value) : String(value));

interface ChartCardProps {
  title: string;
  description?: ReactNode;
  /** Plain-language summary for screen readers (what the chart shows). */
  summary: string;
  empty?: boolean;
  emptyText?: string;
  height?: number;
  action?: ReactNode;
  children: ReactNode;
}

export function ChartCard({
  title,
  description,
  summary,
  empty,
  emptyText = "No data recorded for this period yet.",
  height = 280,
  action,
  children,
}: ChartCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>
        {empty ? (
          <EmptyState icon={BarChart3} title="Nothing to chart" description={emptyText} className="py-8" />
        ) : (
          <figure role="img" aria-label={`${title}. ${summary}`} style={{ height }} className="w-full">
            {children}
          </figure>
        )}
      </CardContent>
    </Card>
  );
}
