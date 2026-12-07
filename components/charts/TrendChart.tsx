"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface Series {
  key: string;
  label: string;
  /** CSS colour, normally var(--chart-N) */
  color: string;
  type?: "area" | "bar" | "line";
}

interface TrendChartProps {
  data: Record<string, string | number>[];
  xKey: string;
  series: Series[];
  height?: number;
  valueFormatter?: (v: number) => string;
  /** Accessible summary of what the chart shows. */
  summary: string;
}

const axis = { stroke: "var(--muted-foreground)", fontSize: 12, tickLine: false, axisLine: false } as const;

function ChartTooltip({
  active,
  payload,
  label,
  series,
  valueFormatter,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number }[];
  label?: string;
  series: Series[];
  valueFormatter: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((p) => {
        const s = series.find((x) => x.key === p.dataKey);
        return (
          <p key={String(p.dataKey)} className="tabular flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: s?.color }} aria-hidden />
            {s?.label}: <span className="font-medium text-foreground">{valueFormatter(Number(p.value ?? 0))}</span>
          </p>
        );
      })}
    </div>
  );
}

export function TrendChart({ data, xKey, series, height = 240, valueFormatter = (v) => v.toLocaleString("en-NG"), summary }: TrendChartProps) {
  const allBars = series.every((s) => s.type === "bar");
  const allAreas = series.every((s) => (s.type ?? "area") === "area");
  const Chart = allBars ? BarChart : allAreas ? AreaChart : ComposedChart;

  return (
    <figure className="w-full" aria-label={summary}>
      <div style={{ height }} role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height="100%">
          <Chart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey={xKey} {...axis} minTickGap={16} />
            <YAxis {...axis} width={56} tickFormatter={(v: number) => valueFormatter(v)} />
            <Tooltip
              cursor={{ fill: "var(--muted)", stroke: "var(--border)" }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  payload={props.payload as unknown as { dataKey?: string | number; value?: number }[] | undefined}
                  label={String(props.label ?? "")}
                  series={series}
                  valueFormatter={valueFormatter}
                />
              )}
            />
            {series.map((s) =>
              (s.type ?? "area") === "bar" ? (
                <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
              ) : s.type === "line" ? (
                <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} type="monotone" />
              ) : (
                <Area
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  type="monotone"
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#fill-${s.key})`}
                  activeDot={{ r: 4 }}
                />
              )
            )}
          </Chart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && (
        <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
