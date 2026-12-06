"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Bird, BookOpen, CalendarDays, Coins, Egg, Pencil, Skull, Syringe, Wheat } from "lucide-react";
import { Page, PageHeader, KpiCard, KpiGrid, EmptyState } from "@/components/shared/Page";
import { BatchFormDialog } from "@/components/poultry/BatchFormDialog";
import { TrendChart } from "@/components/charts/TrendChart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useDB } from "@/lib/store";
import { canAccess } from "@/lib/nav";
import {
  batchAge,
  cumulativeMortalityPercent,
  dailyTotals,
  feedCost,
  feedPerBirdGrams,
  hdpPercent,
  isLaying,
  vaccinationStatus,
} from "@/lib/data/metrics";
import { formatCurrency, formatDate, formatNumber, formatShortDate } from "@/lib/format";

const VAC_BADGE = {
  COMPLETED: { label: "Done", variant: "success" },
  UPCOMING: { label: "Upcoming", variant: "info" },
  OVERDUE: { label: "Overdue", variant: "danger" },
} as const;

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2.5 last:border-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{value}</dd>
    </div>
  );
}

export default function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const batch = useDB((d) => d.batches.find((b) => b.id === id));
  const allLogs = useDB((d) => d.dailyLogs);
  const allVaccinations = useDB((d) => d.vaccinations);
  const settings = useDB((d) => d.settings);
  const role = useDB((d) => d.session!.role);
  const [editOpen, setEditOpen] = useState(false);
  const [editKey, setEditKey] = useState(0);

  const logs = useMemo(
    () => allLogs.filter((l) => l.batchId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [allLogs, id]
  );
  const vaccinations = useMemo(
    () => allVaccinations.filter((v) => v.batchId === id).sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate)),
    [allVaccinations, id]
  );

  if (!batch) {
    return (
      <Page>
        <EmptyState
          icon={Bird}
          title="Batch not found"
          description="It may have been deleted. Check the batch list."
          action={
            <Button render={<Link href="/batches" />} nativeButton={false}>
              Back to batches
            </Button>
          }
        />
      </Page>
    );
  }

  const age = batchAge(batch.arrivalDate);
  const laying = isLaying(batch, settings);
  const deaths = batch.initialCount - batch.currentCount;
  const mortality = cumulativeMortalityPercent(batch);
  const last14 = dailyTotals(logs, 14);
  const last7 = last14.slice(7);
  const eggs7 = last7.reduce((t, r) => t + r.eggs, 0);
  const feed7 = last7.reduce((t, r) => t + r.feedKg, 0);
  const daysLogged7 = last7.filter((r) => r.feedKg || r.eggs || r.mortality).length || 1;
  const hdp7 = laying ? hdpPercent(eggs7 / daysLogged7, batch.currentCount) : 0;
  const feedPerBird = feedPerBirdGrams(feed7 / daysLogged7, batch.currentCount);
  const totalFeed = logs.reduce((t, l) => t + l.feedKg, 0);
  const chart = last14.map((r) => ({
    label: format(parseISO(r.date), "dd MMM"),
    eggs: r.eggs,
    mortality: r.mortality,
    feedKg: r.feedKg,
    gPerBird: Math.round(feedPerBirdGrams(r.feedKg, batch.currentCount)),
  }));
  const canEdit = role === "OWNER" || role === "MANAGER";
  const canLog = canAccess(role, "/daily-log");

  return (
    <Page>
      <PageHeader
        back={{ href: "/batches", label: "Batches" }}
        title={batch.batchCode}
        meta={
          <>
            <Badge variant={batch.type === "LAYER" ? "harvest" : "info"}>{batch.type === "LAYER" ? "Layer" : "Broiler"}</Badge>
            <Badge variant={batch.status === "ACTIVE" ? "success" : "neutral"}>
              {batch.status === "ACTIVE" ? "Active" : batch.status.toLowerCase()}
            </Badge>
          </>
        }
        description={`${batch.breed} · ${age.weeks} weeks ${age.days} days old · from ${batch.supplier}`}
        actions={
          <>
            {canEdit && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditKey((k) => k + 1);
                  setEditOpen(true);
                }}
              >
                <Pencil aria-hidden /> Edit
              </Button>
            )}
            {canLog && batch.status === "ACTIVE" && (
              <Button render={<Link href="/daily-log" />} nativeButton={false}>
                <BookOpen aria-hidden /> Record today
              </Button>
            )}
          </>
        }
      />

      <KpiGrid>
        <KpiCard label="Birds alive" value={formatNumber(batch.currentCount)} icon={Bird} hint={`of ${formatNumber(batch.initialCount)} received`} />
        <KpiCard
          label="Mortality"
          value={`${mortality.toFixed(2)}%`}
          icon={Skull}
          tone={mortality >= 5 ? "danger" : "neutral"}
          hint={`${formatNumber(deaths)} birds`}
        />
        {laying ? (
          <KpiCard label="HDP · 7-day avg" value={`${hdp7.toFixed(1)}%`} icon={Egg} tone="harvest" hint={`${formatNumber(eggs7)} eggs`} />
        ) : (
          <KpiCard
            label={batch.type === "LAYER" ? "Point of lay" : "Age"}
            value={batch.type === "LAYER" ? `in ${Math.max(0, settings.layerMaturityWeeks - age.weeks)} wks` : `${age.weeks} wks`}
            icon={CalendarDays}
            tone="harvest"
            hint={batch.type === "LAYER" ? `at ${settings.layerMaturityWeeks} weeks` : "Broiler"}
          />
        )}
        <KpiCard label="Feed · 7-day avg" value={`${formatNumber(feedPerBird)} g`} icon={Wheat} tone="info" hint="per bird per day" />
      </KpiGrid>

      <Tabs defaultValue="performance">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="log">Logbook ({logs.length})</TabsTrigger>
          <TabsTrigger value="health">Health ({vaccinations.length})</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="mt-4 grid gap-6 lg:grid-cols-2">
          {laying && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Eggs collected</CardTitle>
                <CardDescription>Last 14 days</CardDescription>
              </CardHeader>
              <CardContent>
                <TrendChart
                  data={chart}
                  xKey="label"
                  series={[{ key: "eggs", label: "Eggs", color: "var(--chart-2)" }]}
                  summary={`${formatNumber(eggs7)} eggs in the last 7 days`}
                />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Deaths per day</CardTitle>
              <CardDescription>Last 14 days</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={chart}
                xKey="label"
                height={200}
                series={[{ key: "mortality", label: "Deaths", color: "var(--chart-4)", type: "bar" }]}
                summary="Daily deaths over 14 days"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Feed per bird</CardTitle>
              <CardDescription>Grams per bird per day</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={chart}
                xKey="label"
                height={200}
                series={[{ key: "gPerBird", label: "g/bird", color: "var(--chart-1)", type: "bar" }]}
                summary="Feed grams per bird per day over 14 days"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log" className="mt-4">
          <Card className="py-0">
            {logs.length === 0 ? (
              <EmptyState icon={BookOpen} title="No log entries yet" description="Entries appear here when you save the Daily Log." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Deaths</TableHead>
                    <TableHead className="text-right">Feed (kg)</TableHead>
                    <TableHead className="text-right">g/bird</TableHead>
                    {batch.type === "LAYER" && <TableHead className="text-right">Eggs</TableHead>}
                    {batch.type === "LAYER" && <TableHead className="text-right">HDP</TableHead>}
                    <TableHead>Notes</TableHead>
                    <TableHead>By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.slice(0, 60).map((l) => {
                    const high = (l.mortality / batch.currentCount) * 100 >= settings.mortalityAlertPercent;
                    return (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">{formatDate(l.date)}</TableCell>
                        <TableCell className={cn("text-right", high && "font-semibold text-danger")}>{l.mortality}</TableCell>
                        <TableCell className="text-right">{formatNumber(l.feedKg)}</TableCell>
                        <TableCell className="text-right">{formatNumber(feedPerBirdGrams(l.feedKg, batch.currentCount))}</TableCell>
                        {batch.type === "LAYER" && <TableCell className="text-right">{l.eggsCollected ? formatNumber(l.eggsCollected) : "—"}</TableCell>}
                        {batch.type === "LAYER" && (
                          <TableCell className="text-right">
                            {l.eggsCollected ? `${hdpPercent(l.eggsCollected, batch.currentCount).toFixed(1)}%` : "—"}
                          </TableCell>
                        )}
                        <TableCell className="max-w-64 truncate whitespace-normal text-muted-foreground">{l.observations || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{l.recordedBy}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Vaccinations</CardTitle>
                <CardDescription>Schedule and history for this batch</CardDescription>
              </div>
              {canAccess(role, "/vaccinations") && (
                <Button variant="outline" render={<Link href="/vaccinations" />} nativeButton={false}>
                  <Syringe aria-hidden /> Manage
                </Button>
              )}
            </CardHeader>
            <CardContent className="px-2">
              {vaccinations.length === 0 ? (
                <EmptyState icon={Syringe} title="No vaccinations scheduled" className="py-8" />
              ) : (
                <ul className="divide-y">
                  {vaccinations.map((v) => {
                    const st = vaccinationStatus(v);
                    return (
                      <li key={v.id} className="flex items-center justify-between gap-3 px-2 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{v.vaccineName}</p>
                          <p className="text-xs text-muted-foreground">
                            {v.dose} · {st === "COMPLETED" ? `given ${formatShortDate(v.administeredDate ?? v.scheduledDate)}` : `due ${formatShortDate(v.scheduledDate)}`}
                          </p>
                        </div>
                        <Badge variant={VAC_BADGE[st].variant}>{VAC_BADGE[st].label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details" className="mt-4 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Batch information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <Detail label="Batch code" value={batch.batchCode} />
                <Detail label="Breed" value={batch.breed} />
                <Detail label="Arrived" value={formatDate(batch.arrivalDate)} />
                <Detail label="Supplier" value={batch.supplier} />
                <Detail label="Notes" value={batch.notes || "—"} />
              </dl>
            </CardContent>
          </Card>
          {canAccess(role, "/financial") && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Coins className="size-4 text-muted-foreground" aria-hidden /> Costs
                </CardTitle>
                <CardDescription>Bird purchase plus logged feed (estimate)</CardDescription>
              </CardHeader>
              <CardContent>
                <dl>
                  <Detail label="Birds" value={`${formatNumber(batch.initialCount)} × ${formatCurrency(batch.costPerBird)}`} />
                  <Detail label="Purchase cost" value={formatCurrency(batch.initialCount * batch.costPerBird)} />
                  <Detail label={`Feed logged (${formatNumber(totalFeed)} kg)`} value={formatCurrency(feedCost(totalFeed, settings))} />
                  <Detail label="Value lost to mortality" value={<span className="text-danger">{formatCurrency(deaths * batch.costPerBird)}</span>} />
                </dl>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {canEdit && <BatchFormDialog key={editKey} open={editOpen} onOpenChange={setEditOpen} batch={batch} />}
    </Page>
  );
}
