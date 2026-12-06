"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, Bird, CheckCircle2, Egg, Skull, Wheat } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDB } from "@/lib/store";
import {
  activeBatches,
  batchAge,
  cumulativeMortalityPercent,
  dailyTotals,
  feedCost,
  feedPerBirdGrams,
  hdpPercent,
  isLaying,
} from "@/lib/data/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { Page, PageHeader, KpiGrid, KpiCard, EmptyState } from "@/components/shared/Page";
import { ChartCard, CHART, dayLabel, dayTick } from "@/components/reports/ChartCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PERIODS = [7, 14, 30] as const;
type Period = (typeof PERIODS)[number];

/** Laying flocks below this hen-day % get flagged. */
const LOW_HDP = 80;

const xAxisProps = {
  dataKey: "date",
  tickFormatter: dayTick,
  tick: CHART.tick,
  tickLine: false,
  axisLine: { stroke: "var(--border)" },
  minTickGap: 16,
  label: { value: "Date", position: "insideBottom" as const, offset: -10, ...CHART.axisLabel },
};
const yLabel = (value: string, side: "left" | "right" = "left") => ({
  value,
  angle: side === "left" ? -90 : 90,
  position: side === "left" ? ("insideLeft" as const) : ("insideRight" as const),
  ...CHART.axisLabel,
});
const margin = { top: 8, right: 8, bottom: 16, left: 8 };

export default function AnalyticsPage() {
  const batches = useDB((db) => db.batches);
  const dailyLogs = useDB((db) => db.dailyLogs);
  const settings = useDB((db) => db.settings);
  const [period, setPeriod] = useState<Period>(14);

  const today = useMemo(() => new Date(), []);
  const active = useMemo(() => activeBatches(batches), [batches]);
  const layingHens = useMemo(
    () => active.filter((b) => isLaying(b, settings, today)).reduce((t, b) => t + b.currentCount, 0),
    [active, settings, today]
  );
  const totalBirds = active.reduce((t, b) => t + b.currentCount, 0);

  const series = useMemo(
    () =>
      dailyTotals(dailyLogs, period, today).map((d) => ({
        ...d,
        hdp: hdpPercent(d.eggs, layingHens),
        feedPerBird: feedPerBirdGrams(d.feedKg, totalBirds),
      })),
    [dailyLogs, period, today, layingHens, totalBirds]
  );
  const startKey = series[0]!.date;
  const hasData = series.some((d) => d.eggs || d.feedKg || d.mortality);

  const totals = useMemo(() => {
    const eggs = series.reduce((t, d) => t + d.eggs, 0);
    const mortality = series.reduce((t, d) => t + d.mortality, 0);
    const feedKg = series.reduce((t, d) => t + d.feedKg, 0);
    const loggedDays = series.filter((d) => d.eggs || d.feedKg || d.mortality).length || 1;
    return {
      eggs,
      mortality,
      feedKg,
      avgEggs: eggs / loggedDays,
      avgHdp: hdpPercent(eggs / loggedDays, layingHens),
      avgFeedPerBird: feedPerBirdGrams(feedKg / loggedDays, totalBirds),
      mortalityPct: totalBirds + mortality ? (mortality / (totalBirds + mortality)) * 100 : 0,
      cost: feedCost(feedKg, settings),
    };
  }, [series, layingHens, totalBirds, settings]);

  const perBatch = useMemo(
    () =>
      active.map((b) => {
        const logs = dailyLogs.filter((l) => l.batchId === b.id && l.date >= startKey);
        const days = new Set(logs.map((l) => l.date)).size;
        const eggs = logs.reduce((t, l) => t + l.eggsCollected, 0);
        const feedKg = logs.reduce((t, l) => t + l.feedKg, 0);
        const deaths = logs.reduce((t, l) => t + l.mortality, 0);
        const laying = isLaying(b, settings, today);
        const worstDayPct = logs.reduce(
          (m, l) => Math.max(m, b.currentCount ? (l.mortality / b.currentCount) * 100 : 0),
          0
        );
        return {
          batch: b,
          age: batchAge(b.arrivalDate, today),
          laying,
          days,
          deaths,
          hdp: laying && days ? hdpPercent(eggs / days, b.currentCount) : null,
          cumMortality: cumulativeMortalityPercent(b),
          feedPerBird: days ? feedPerBirdGrams(feedKg / days, b.currentCount) : 0,
          mortalityAlert: worstDayPct >= settings.mortalityAlertPercent,
        };
      }),
    [active, dailyLogs, startKey, settings, today]
  );

  const alerts = perBatch.flatMap((p) => {
    const out: { id: string; title: string; detail: string }[] = [];
    if (p.mortalityAlert)
      out.push({
        id: `${p.batch.id}-mort`,
        title: `${p.batch.batchCode}: high daily mortality`,
        detail: `At least one day exceeded the ${formatPercent(settings.mortalityAlertPercent)} alert threshold in the last ${period} days.`,
      });
    if (p.hdp !== null && p.hdp < LOW_HDP)
      out.push({
        id: `${p.batch.id}-hdp`,
        title: `${p.batch.batchCode}: low lay rate`,
        detail: `Average hen-day production is ${formatPercent(p.hdp)} (target ${LOW_HDP}%+).`,
      });
    if (p.days === 0)
      out.push({
        id: `${p.batch.id}-nolog`,
        title: `${p.batch.batchCode}: no daily logs`,
        detail: `Nothing recorded in the last ${period} days.`,
      });
    return out;
  });

  const periodLabel = `last ${period} days`;

  return (
    <Page>
      <PageHeader
        title="Analytics"
        description="Flock performance from the Daily Log: eggs, mortality and feed."
        actions={
          <div role="group" aria-label="Period" className="flex rounded-lg border bg-muted p-1">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "min-h-9 flex-1 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex-none",
                  period === p ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {p} days
              </button>
            ))}
          </div>
        }
      />

      <KpiGrid>
        <KpiCard
          label="Active birds"
          value={formatNumber(totalBirds)}
          icon={Bird}
          tone="primary"
          hint={`${active.length} active batch${active.length === 1 ? "" : "es"}`}
        />
        <KpiCard
          label="Avg hen-day production"
          value={layingHens ? formatPercent(totals.avgHdp) : "—"}
          icon={Egg}
          tone="harvest"
          hint={layingHens ? `${formatNumber(Math.round(totals.avgEggs))} eggs/day` : "No laying flocks"}
        />
        <KpiCard
          label={`Mortality (${period} d)`}
          value={formatNumber(totals.mortality)}
          icon={Skull}
          tone={totals.mortalityPct > 1 ? "danger" : "neutral"}
          hint={`${formatPercent(totals.mortalityPct, 2)} of flock`}
        />
        <KpiCard
          label="Feed per bird"
          value={`${formatNumber(totals.avgFeedPerBird)} g/day`}
          icon={Wheat}
          tone="info"
          hint={`${formatNumber(totals.feedKg)} kg · ~${formatCurrency(totals.cost)}`}
        />
      </KpiGrid>

      {!hasData ? (
        <Card>
          <EmptyState
            icon={Activity}
            title={`No daily logs in the ${periodLabel}`}
            description="Charts fill in as the team records eggs, mortality and feed in the Daily Log."
            action={
              <Button render={<Link href="/daily-log" />} nativeButton={false}>
                Open Daily Log
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Egg production"
            description={`Eggs collected per day and hen-day %, ${periodLabel}`}
            summary={`${formatNumber(totals.eggs)} eggs in the ${periodLabel}, average hen-day production ${formatPercent(totals.avgHdp)}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series} margin={margin}>
                <CartesianGrid {...CHART.grid} />
                <XAxis {...xAxisProps} />
                <YAxis
                  yAxisId="eggs"
                  tick={CHART.tick}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v: number) => formatNumber(v)}
                  label={yLabel("Eggs")}
                />
                <YAxis
                  yAxisId="hdp"
                  orientation="right"
                  domain={[0, 100]}
                  tick={CHART.tick}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v: number) => `${v}%`}
                  label={yLabel("HDP %", "right")}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  cursor={CHART.cursor}
                  labelFormatter={dayLabel}
                  formatter={(v, name) =>
                    name === "HDP %" ? formatPercent(Number(v)) : `${formatNumber(Number(v))} eggs`
                  }
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
                <Bar yAxisId="eggs" dataKey="eggs" name="Eggs" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                <Line
                  yAxisId="hdp"
                  type="monotone"
                  dataKey="hdp"
                  name="HDP %"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Mortality"
            description={`Deaths per day, all active batches, ${periodLabel}`}
            summary={`${formatNumber(totals.mortality)} deaths in the ${periodLabel}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={margin}>
                <CartesianGrid {...CHART.grid} />
                <XAxis {...xAxisProps} />
                <YAxis
                  allowDecimals={false}
                  tick={CHART.tick}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  label={yLabel("Birds")}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  cursor={CHART.cursor}
                  labelFormatter={dayLabel}
                  formatter={(v) => `${formatNumber(Number(v))} birds`}
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
                <Bar dataKey="mortality" name="Deaths" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Feed consumption"
            description={`Feed used per day (kg), ${periodLabel}`}
            summary={`${formatNumber(totals.feedKg)} kg of feed used in the ${periodLabel}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={margin}>
                <CartesianGrid {...CHART.grid} />
                <XAxis {...xAxisProps} />
                <YAxis
                  tick={CHART.tick}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v: number) => formatNumber(v)}
                  label={yLabel("Feed (kg)")}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  cursor={CHART.cursor}
                  labelFormatter={dayLabel}
                  formatter={(v) => `${formatNumber(Number(v))} kg`}
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
                <Bar dataKey="feedKg" name="Feed (kg)" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Feed per bird"
            description={`Grams per bird per day, ${periodLabel}`}
            summary={`Average ${formatNumber(totals.avgFeedPerBird)} grams of feed per bird per day.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={margin}>
                <CartesianGrid {...CHART.grid} />
                <XAxis {...xAxisProps} />
                <YAxis
                  tick={CHART.tick}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v: number) => formatNumber(v)}
                  label={yLabel("g / bird")}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  labelFormatter={dayLabel}
                  formatter={(v) => `${formatNumber(Number(v), 1)} g/bird`}
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
                <Line
                  type="monotone"
                  dataKey="feedPerBird"
                  name="Feed per bird (g)"
                  stroke="var(--chart-3)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Batch performance</CardTitle>
          <CardDescription>Active batches, averaged over the {periodLabel}.</CardDescription>
        </CardHeader>
        <CardContent>
          {perBatch.length === 0 ? (
            <EmptyState
              icon={Bird}
              title="No active batches"
              description="Add a batch to start tracking performance."
              action={
                <Button render={<Link href="/batches" />} nativeButton={false}>
                  Go to batches
                </Button>
              }
            />
          ) : (
            <>
              <ul className="space-y-3 md:hidden">
                {perBatch.map((p) => (
                  <li key={p.batch.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link href={`/batches/${p.batch.id}`} className="font-medium text-foreground hover:underline">
                          {p.batch.batchCode}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {p.batch.type === "LAYER" ? "Layer" : "Broiler"} · {p.age.weeks}w {p.age.days}d ·{" "}
                          {formatNumber(p.batch.currentCount)} birds
                        </p>
                      </div>
                      {p.laying ? <Badge variant="harvest">Laying</Badge> : <Badge variant="neutral">Growing</Badge>}
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <dt className="text-muted-foreground">HDP</dt>
                        <dd className="tabular font-medium">{p.hdp === null ? "—" : formatPercent(p.hdp)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Cum. mortality</dt>
                        <dd className="tabular font-medium">{formatPercent(p.cumMortality, 2)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Feed/bird</dt>
                        <dd className="tabular font-medium">{formatNumber(p.feedPerBird)} g</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead className="text-right">Birds</TableHead>
                      <TableHead className="text-right">HDP %</TableHead>
                      <TableHead className="text-right">Deaths ({period} d)</TableHead>
                      <TableHead className="text-right">Cum. mortality</TableHead>
                      <TableHead className="text-right">Feed (g/bird/day)</TableHead>
                      <TableHead>Stage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {perBatch.map((p) => (
                      <TableRow key={p.batch.id}>
                        <TableCell className="font-medium">
                          <Link href={`/batches/${p.batch.id}`} className="hover:underline">
                            {p.batch.batchCode}
                          </Link>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {p.batch.type === "LAYER" ? "Layer" : "Broiler"}
                          </span>
                        </TableCell>
                        <TableCell className="tabular">
                          {p.age.weeks}w {p.age.days}d
                        </TableCell>
                        <TableCell className="tabular text-right">{formatNumber(p.batch.currentCount)}</TableCell>
                        <TableCell
                          className={cn(
                            "tabular text-right",
                            p.hdp !== null && p.hdp < LOW_HDP && "font-medium text-warning"
                          )}
                        >
                          {p.hdp === null ? "—" : formatPercent(p.hdp)}
                        </TableCell>
                        <TableCell className="tabular text-right">{formatNumber(p.deaths)}</TableCell>
                        <TableCell className="tabular text-right">{formatPercent(p.cumMortality, 2)}</TableCell>
                        <TableCell className="tabular text-right">{formatNumber(p.feedPerBird)}</TableCell>
                        <TableCell>
                          {p.laying ? <Badge variant="harvest">Laying</Badge> : <Badge variant="neutral">Growing</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="size-4 text-warning" aria-hidden /> Needs attention
          </CardTitle>
          <CardDescription>Flags from the {periodLabel} of logs.</CardDescription>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" aria-hidden /> All active batches are within normal ranges.
            </p>
          ) : (
            <ul className="space-y-2">
              {alerts.map((a) => (
                <li key={a.id} className="flex gap-3 rounded-lg border bg-warning-soft/40 p-3">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <div>
                    <p className="text-sm font-medium text-foreground">{a.title}</p>
                    <p className="text-sm text-muted-foreground">{a.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
