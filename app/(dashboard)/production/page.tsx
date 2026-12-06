"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { addDays, startOfDay } from "date-fns";
import { toast } from "sonner";
import { ArrowRight, Egg, Info, Package, Pencil, Plus, ShieldAlert, Star, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCollection, useDB, newId } from "@/lib/store";
import { activeBatches, dailyTotals } from "@/lib/data/metrics";
import type { ProductionRecord } from "@/lib/data/types";
import { formatDate, formatNumber, formatPercent, toDateKey } from "@/lib/format";
import { Page, PageHeader, KpiGrid, KpiCard, EmptyState } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { ChartCard, CHART, dayLabel, dayTick } from "@/components/reports/ChartCard";
import { ProductionFormDialog, type ProductionInput } from "@/components/reports/ProductionFormDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const WINDOW_DAYS = 14;
const GRADE_VARIANT = { A: "success", B: "info", C: "warning" } as const;

function GradeBadge({ grade }: { grade: ProductionRecord["qualityGrade"] }) {
  return <Badge variant={GRADE_VARIANT[grade]}>Grade {grade}</Badge>;
}

export default function ProductionPage() {
  const [records, setRecords] = useCollection("production");
  const batches = useDB((db) => db.batches);
  const dailyLogs = useDB((db) => db.dailyLogs);
  const settings = useDB((db) => db.settings);
  const confirm = useConfirm();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ProductionRecord | null>(null);

  const eggsPerCrate = settings.eggsPerCrate || 30;
  const today = useMemo(() => new Date(), []);
  const windowStart = toDateKey(startOfDay(addDays(today, -(WINDOW_DAYS - 1))));

  const batchOptions = useMemo(() => {
    const layers = activeBatches(batches).filter((b) => b.type === "LAYER");
    const current = editing ? batches.find((b) => b.id === editing.batchId) : undefined;
    return current && !layers.includes(current) ? [...layers, current] : layers;
  }, [batches, editing]);

  const sorted = useMemo(
    () => [...records].sort((a, b) => b.date.getTime() - a.date.getTime() || a.batchCode.localeCompare(b.batchCode)),
    [records]
  );
  const recent = useMemo(() => sorted.filter((r) => toDateKey(r.date) >= windowStart), [sorted, windowStart]);

  const kpis = useMemo(() => {
    const graded = recent.reduce((t, r) => t + r.eggsCollected, 0);
    const broken = recent.reduce((t, r) => t + r.brokenEggs, 0);
    const gradeA = recent.filter((r) => r.qualityGrade === "A").reduce((t, r) => t + r.eggsCollected, 0);
    const good = Math.max(0, graded - broken);
    return {
      graded,
      broken,
      brokenRate: graded ? (broken / graded) * 100 : 0,
      gradeAShare: graded ? (gradeA / graded) * 100 : 0,
      crates: Math.floor(good / eggsPerCrate),
      looseEggs: good % eggsPerCrate,
    };
  }, [recent, eggsPerCrate]);

  const chartData = useMemo(() => {
    const days = dailyTotals([], WINDOW_DAYS, today).map((d) => ({ date: d.date, good: 0, broken: 0 }));
    const index = new Map(days.map((d, i) => [d.date, i]));
    for (const r of recent) {
      const i = index.get(toDateKey(r.date));
      if (i === undefined) continue;
      days[i]!.good += Math.max(0, r.eggsCollected - r.brokenEggs);
      days[i]!.broken += r.brokenEggs;
    }
    return days;
  }, [recent, today]);

  // Read-only comparison with the Daily Log, the source of truth for eggs collected per batch.
  const comparison = useMemo(() => {
    const logDays = dailyTotals(dailyLogs, 7, today);
    const start = logDays[0]!.date;
    const graded = records.filter((r) => toDateKey(r.date) >= start).reduce((t, r) => t + r.eggsCollected, 0);
    const logged = logDays.reduce((t, d) => t + d.eggs, 0);
    return { logged, graded, ungraded: Math.max(0, logged - graded) };
  }, [dailyLogs, records, today]);

  const byBatch = useMemo(() => {
    const map = new Map<string, { batchCode: string; eggs: number; broken: number; days: number }>();
    for (const r of recent) {
      const row = map.get(r.batchId) ?? { batchCode: r.batchCode, eggs: 0, broken: 0, days: 0 };
      row.eggs += r.eggsCollected;
      row.broken += r.brokenEggs;
      row.days += 1;
      map.set(r.batchId, row);
    }
    return [...map.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.eggs - a.eggs);
  }, [recent]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (r: ProductionRecord) => {
    setEditing(r);
    setDialogOpen(true);
  };

  const save = (input: ProductionInput) => {
    const batchCode = batches.find((b) => b.id === input.batchId)?.batchCode ?? "";
    const fields = {
      date: new Date(`${input.date}T08:00:00`),
      batchId: input.batchId,
      batchCode,
      eggsCollected: input.eggsCollected,
      brokenEggs: input.brokenEggs,
      qualityGrade: input.qualityGrade,
      notes: input.notes,
    };
    if (editing) {
      setRecords((prev) => prev.map((r) => (r.id === editing.id ? { ...r, ...fields } : r)));
      toast.success("Grading record updated");
    } else {
      setRecords((prev) => [{ id: newId("prod"), ...fields }, ...prev]);
      toast.success(`Recorded ${formatNumber(input.eggsCollected)} eggs for ${batchCode}`);
    }
    setDialogOpen(false);
  };

  const remove = async (r: ProductionRecord) => {
    const ok = await confirm({
      title: "Delete grading record?",
      description: `${r.batchCode} on ${formatDate(r.date)} (${formatNumber(r.eggsCollected)} eggs) will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setRecords((prev) => prev.filter((x) => x.id !== r.id));
    toast.success("Grading record deleted");
  };

  const actions = (r: ProductionRecord) => (
    <>
      <Button size="icon" variant="ghost" onClick={() => openEdit(r)} aria-label={`Edit ${r.batchCode} on ${formatDate(r.date)}`}>
        <Pencil />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="text-danger hover:text-danger"
        onClick={() => remove(r)}
        aria-label={`Delete ${r.batchCode} on ${formatDate(r.date)}`}
      >
        <Trash2 />
      </Button>
    </>
  );

  return (
    <Page>
      <PageHeader
        title="Egg production"
        description="Grading and breakages per batch. Figures cover the last 14 days."
        actions={
          <Button onClick={openNew} className="gap-2">
            <Plus aria-hidden /> Record grading
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border bg-info-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Info className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
          <div className="text-sm">
            <p className="font-medium text-foreground">Daily egg counts are recorded in the Daily Log.</p>
            <p className="text-muted-foreground">
              Last 7 days: <span className="tabular font-medium text-foreground">{formatNumber(comparison.logged)}</span> eggs
              logged, <span className="tabular font-medium text-foreground">{formatNumber(comparison.graded)}</span> graded
              here
              {comparison.ungraded > 0 && (
                <>
                  {" "}
                  (<span className="tabular">{formatNumber(comparison.ungraded)}</span> not yet graded)
                </>
              )}
              .
            </p>
          </div>
        </div>
        <Button variant="outline" render={<Link href="/daily-log" />} nativeButton={false} className="gap-1.5">
          Open Daily Log <ArrowRight aria-hidden />
        </Button>
      </div>

      <KpiGrid>
        <KpiCard label="Eggs graded" value={formatNumber(kpis.graded)} icon={Egg} tone="harvest" hint="Last 14 days" />
        <KpiCard
          label="Saleable crates"
          value={formatNumber(kpis.crates)}
          icon={Package}
          tone="primary"
          hint={`${eggsPerCrate} eggs/crate${kpis.looseEggs ? ` · ${kpis.looseEggs} loose` : ""}`}
        />
        <KpiCard
          label="Breakage rate"
          value={formatPercent(kpis.brokenRate)}
          icon={ShieldAlert}
          tone={kpis.brokenRate > 2 ? "warning" : "neutral"}
          hint={`${formatNumber(kpis.broken)} broken`}
        />
        <KpiCard label="Grade A share" value={formatPercent(kpis.gradeAShare)} icon={Star} tone="info" hint="Of eggs graded" />
      </KpiGrid>

      <ChartCard
        title="Graded eggs per day"
        description="Saleable vs broken eggs, last 14 days"
        summary={`${formatNumber(kpis.graded)} eggs graded over 14 days, ${formatNumber(kpis.broken)} broken.`}
        empty={recent.length === 0}
        emptyText="No grading recorded in the last 14 days."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 16, left: 8 }}>
            <CartesianGrid {...CHART.grid} />
            <XAxis
              dataKey="date"
              tickFormatter={dayTick}
              tick={CHART.tick}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              minTickGap={16}
              label={{ value: "Date", position: "insideBottom", offset: -10, ...CHART.axisLabel }}
            />
            <YAxis
              tick={CHART.tick}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => formatNumber(v)}
              label={{ value: "Eggs", angle: -90, position: "insideLeft", ...CHART.axisLabel }}
            />
            <Tooltip
              contentStyle={CHART.tooltip}
              labelStyle={CHART.tooltipLabel}
              cursor={CHART.cursor}
              labelFormatter={dayLabel}
              formatter={(v) => `${formatNumber(Number(v))} eggs`}
            />
            <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
            <Bar dataKey="good" name="Saleable" stackId="eggs" fill="var(--chart-1)" />
            <Bar dataKey="broken" name="Broken" stackId="eggs" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {byBatch.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By batch</CardTitle>
            <CardDescription>Last 14 days of grading per batch.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {byBatch.map((b) => {
                const good = Math.max(0, b.eggs - b.broken);
                return (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="font-medium text-foreground">{b.batchCode}</p>
                      <p className="text-sm text-muted-foreground">
                        {b.days} record{b.days === 1 ? "" : "s"}
                      </p>
                    </div>
                    <dl className="grid grid-cols-3 gap-4 text-right text-sm">
                      <div>
                        <dt className="text-muted-foreground">Eggs</dt>
                        <dd className="tabular font-medium">{formatNumber(b.eggs)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Broken</dt>
                        <dd className="tabular font-medium">{formatPercent(b.eggs ? (b.broken / b.eggs) * 100 : 0)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Crates</dt>
                        <dd className="tabular font-medium">{formatNumber(Math.floor(good / eggsPerCrate))}</dd>
                      </div>
                    </dl>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Grading records</CardTitle>
          <CardDescription>All records, newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          {sorted.length === 0 ? (
            <EmptyState
              icon={Egg}
              title="No grading records yet"
              description="Record how many eggs were graded, how many broke, and the grade."
              action={
                <Button onClick={openNew} className="gap-2">
                  <Plus aria-hidden /> Record grading
                </Button>
              }
            />
          ) : (
            <>
              <ul className="space-y-3 md:hidden">
                {sorted.map((r) => (
                  <li key={r.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">{r.batchCode}</p>
                        <p className="text-sm text-muted-foreground">{formatDate(r.date)}</p>
                      </div>
                      <GradeBadge grade={r.qualityGrade} />
                    </div>
                    <p className="tabular mt-2 text-sm">
                      <span className="font-medium">{formatNumber(r.eggsCollected)}</span> eggs ·{" "}
                      {formatNumber(r.brokenEggs)} broken ·{" "}
                      {formatNumber(Math.floor(Math.max(0, r.eggsCollected - r.brokenEggs) / eggsPerCrate))} crates
                    </p>
                    {r.notes && <p className="mt-1 text-sm text-muted-foreground">{r.notes}</p>}
                    <div className="mt-2 flex justify-end gap-1">{actions(r)}</div>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead className="text-right">Eggs graded</TableHead>
                      <TableHead className="text-right">Broken</TableHead>
                      <TableHead className="text-right">Crates</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sorted.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="tabular">{formatDate(r.date)}</TableCell>
                        <TableCell className="font-medium">{r.batchCode}</TableCell>
                        <TableCell className="tabular text-right font-medium">{formatNumber(r.eggsCollected)}</TableCell>
                        <TableCell className="tabular text-right">{formatNumber(r.brokenEggs)}</TableCell>
                        <TableCell className="tabular text-right">
                          {formatNumber(Math.floor(Math.max(0, r.eggsCollected - r.brokenEggs) / eggsPerCrate))}
                        </TableCell>
                        <TableCell>
                          <GradeBadge grade={r.qualityGrade} />
                        </TableCell>
                        <TableCell className="max-w-52 truncate text-muted-foreground" title={r.notes}>
                          {r.notes || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">{actions(r)}</div>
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

      <ProductionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        record={editing}
        batches={batchOptions}
        onSave={save}
      />
    </Page>
  );
}
