"use client";

import { useMemo } from "react";
import Link from "next/link";
import { format, parseISO, subMonths } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  Bird,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Egg,
  PackageX,
  Skull,
  Syringe,
  TrendingUp,
  Wallet,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { Page, PageHeader, KpiCard, KpiGrid, EmptyState } from "@/components/shared/Page";
import { TrendChart } from "@/components/charts/TrendChart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDB } from "@/lib/store";
import { canAccess } from "@/lib/nav";
import { cn } from "@/lib/utils";
import {
  activeBatches,
  batchAge,
  cumulativeMortalityPercent,
  dailyTotals,
  dueVaccinations,
  hdpPercent,
  isLaying,
  lowStockItems,
  monthTotals,
  monthlySeries,
  percentChange,
} from "@/lib/data/metrics";
import { formatCompactCurrency, formatCurrency, formatNumber, formatShortDate, toDateKey } from "@/lib/format";

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

interface Attention {
  id: string;
  icon: LucideIcon;
  tone: "danger" | "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

const TONE: Record<Attention["tone"], string> = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
};

export default function DashboardPage() {
  const db = useDB((d) => d);
  const { session, settings } = db;
  const role = session!.role;
  const showMoney = canAccess(role, "/financial");
  const canLog = canAccess(role, "/daily-log");
  const today = toDateKey();

  const m = useMemo(() => {
    const batches = activeBatches(db.batches);
    const birds = batches.reduce((t, b) => t + b.currentCount, 0);
    const hens = batches.filter((b) => isLaying(b, db.settings)).reduce((t, b) => t + b.currentCount, 0);
    const last14 = dailyTotals(db.dailyLogs, 14);
    const last7 = last14.slice(7);
    const prev7 = last14.slice(0, 7);
    const sum = (rows: typeof last14, k: "eggs" | "mortality" | "feedKg") => rows.reduce((t, r) => t + r[k], 0);

    // "Latest day" = today if logged, otherwise the most recent logged day.
    const latest = [...last14].reverse().find((r) => r.eggs || r.feedKg || r.mortality);
    const todayLogged = db.dailyLogs.some((l) => l.date === toDateKey());
    const loggedToday = new Set(db.dailyLogs.filter((l) => l.date === toDateKey()).map((l) => l.batchId));
    const missingToday = batches.filter((b) => !loggedToday.has(b.id));

    const thisMonth = monthTotals(db.sales, db.procurement);
    const lastMonth = monthTotals(db.sales, db.procurement, subMonths(new Date(), 1));

    return {
      batches,
      birds,
      hens,
      last14,
      latest,
      todayLogged,
      missingToday,
      eggs7: sum(last7, "eggs"),
      eggsPrev7: sum(prev7, "eggs"),
      deaths7: sum(last7, "mortality"),
      deathsPrev7: sum(prev7, "mortality"),
      feed7: sum(last7, "feedKg"),
      thisMonth,
      lastMonth,
      series: monthlySeries(db.sales, db.procurement, 6),
    };
  }, [db]);

  const attention = useMemo<Attention[]>(() => {
    const items: Attention[] = [];
    dueVaccinations(db.vaccinations, 7).forEach((v) =>
      items.push({
        id: v.id,
        icon: Syringe,
        tone: v.status === "OVERDUE" ? "danger" : "warning",
        title: `${v.vaccineName} — ${v.batchCode}`,
        detail: v.status === "OVERDUE" ? `Overdue since ${formatShortDate(v.scheduledDate)}` : `Due ${formatShortDate(v.scheduledDate)}`,
        href: "/vaccinations",
      })
    );
    lowStockItems(db.inventory).forEach((i) =>
      items.push({
        id: i.id,
        icon: PackageX,
        tone: i.currentStock === 0 ? "danger" : "warning",
        title: `${i.item} is low`,
        detail: `${formatNumber(i.currentStock, i.currentStock % 1 ? 1 : 0)} ${i.unit} left · reorder at ${i.reorderLevel}`,
        href: "/inventory",
      })
    );
    const latestDate = m.latest?.date;
    if (latestDate) {
      db.dailyLogs
        .filter((l) => l.date === latestDate)
        .forEach((l) => {
          const b = db.batches.find((x) => x.id === l.batchId);
          if (!b) return;
          const pct = (l.mortality / (b.currentCount + l.mortality)) * 100;
          if (pct >= settings.mortalityAlertPercent)
            items.push({
              id: l.id,
              icon: Skull,
              tone: "danger",
              title: `High mortality in ${b.batchCode}`,
              detail: `${l.mortality} deaths on ${formatShortDate(l.date)} (${pct.toFixed(2)}%)`,
              href: `/batches/${b.id}`,
            });
        });
    }
    if (canAccess(role, "/orders")) {
      const pending = db.orders.filter((o) => o.orderStatus === "PENDING");
      if (pending.length)
        items.push({
          id: "orders",
          icon: ClipboardList,
          tone: "info",
          title: `${pending.length} new customer order${pending.length > 1 ? "s" : ""}`,
          detail: `${formatCurrency(pending.reduce((t, o) => t + o.total, 0))} awaiting confirmation`,
          href: "/orders",
        });
    }
    return items.filter((i) => canAccess(role, i.href));
  }, [db, m.latest, role, settings.mortalityAlertPercent]);

  // Leave today off the charts until something is logged, so the line doesn't "crash" to zero.
  const chartRows = m.todayLogged ? m.last14 : m.last14.slice(0, -1);
  const chartData = chartRows.map((r) => ({ ...r, label: format(parseISO(r.date), "dd MMM") }));
  const latestHdp = m.latest ? hdpPercent(m.latest.eggs, m.hens) : 0;

  return (
    <Page>
      <PageHeader
        title={`${greeting()}, ${session!.name.split(" ")[0]}`}
        description={`${format(new Date(), "EEEE, dd MMMM yyyy")} · ${settings.farmName}`}
        actions={
          canLog && (
            <Button render={<Link href="/daily-log" />} nativeButton={false}>
              <BookOpen aria-hidden /> {m.todayLogged ? "Update today’s log" : "Record today’s log"}
            </Button>
          )
        }
      />

      {canLog && m.missingToday.length > 0 && (
        <Link
          href="/daily-log"
          className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-warning transition-shadow hover:shadow-md"
        >
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <p className="flex-1 text-sm">
            <span className="font-semibold">Today’s log is not complete.</span>{" "}
            {m.missingToday.map((b) => b.batchCode).join(", ")} {m.missingToday.length > 1 ? "have" : "has"} no entry for{" "}
            {format(new Date(), "dd MMM")}.
          </p>
          <ArrowRight className="size-4 shrink-0" aria-hidden />
        </Link>
      )}

      <KpiGrid>
        <KpiCard
          label="Birds on farm"
          value={formatNumber(m.birds)}
          icon={Bird}
          hint={`${m.batches.length} active batches`}
          href="/batches"
        />
        <KpiCard
          label={m.latest?.date === today ? "Eggs today" : "Eggs (last logged day)"}
          value={formatNumber(m.latest?.eggs ?? 0)}
          icon={Egg}
          tone="harvest"
          hint={m.latest ? `HDP ${latestHdp.toFixed(1)}% · ${formatShortDate(m.latest.date)}` : "No entries yet"}
          href="/production"
        />
        <KpiCard
          label="Deaths · 7 days"
          value={formatNumber(m.deaths7)}
          icon={Skull}
          tone="danger"
          trend={{ value: percentChange(m.deaths7, m.deathsPrev7), label: "vs prior week", goodWhen: "down" }}
        />
        <KpiCard
          label="Feed · 7 days"
          value={`${formatNumber(m.feed7)} kg`}
          icon={Wheat}
          tone="info"
          hint={`${formatNumber(m.feed7 / settings.kgPerBag)} bags · ${formatNumber(m.birds ? (m.feed7 * 1000) / 7 / m.birds : 0)} g/bird/day`}
        />
      </KpiGrid>

      {showMoney && (
        <KpiGrid className="lg:grid-cols-3">
          <KpiCard
            label={`Revenue · ${format(new Date(), "MMMM")}`}
            value={formatCurrency(m.thisMonth.revenue)}
            icon={TrendingUp}
            trend={{ value: percentChange(m.thisMonth.revenue, m.lastMonth.revenue), label: "vs last month" }}
            href="/financial"
          />
          <KpiCard
            label={`Expenses · ${format(new Date(), "MMMM")}`}
            value={formatCurrency(m.thisMonth.expenses)}
            icon={Wallet}
            tone="warning"
            trend={{ value: percentChange(m.thisMonth.expenses, m.lastMonth.expenses), label: "vs last month", goodWhen: "down" }}
            href="/procurement"
          />
          <div className="col-span-2 lg:col-span-1">
            <KpiCard
              label="Profit this month"
              value={formatCurrency(m.thisMonth.profit)}
              icon={CheckCircle2}
              tone={m.thisMonth.profit >= 0 ? "primary" : "danger"}
              hint={m.thisMonth.revenue ? `${((m.thisMonth.profit / m.thisMonth.revenue) * 100).toFixed(1)}% margin` : undefined}
              href="/financial"
            />
          </div>
        </KpiGrid>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Egg production</CardTitle>
            <CardDescription>Eggs collected per day, last 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={chartData}
              xKey="label"
              series={[{ key: "eggs", label: "Eggs", color: "var(--chart-2)" }]}
              summary={`Egg production over 14 days, ${formatNumber(m.eggs7)} eggs in the last 7 days`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Needs attention</CardTitle>
            <CardDescription>{attention.length ? `${attention.length} item${attention.length > 1 ? "s" : ""}` : "All clear"}</CardDescription>
          </CardHeader>
          <CardContent className="px-2">
            {attention.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Nothing urgent" description="No overdue vaccines, low stock or mortality spikes." className="py-8" />
            ) : (
              <ul className="max-h-80 space-y-1 overflow-y-auto">
                {attention.map((a) => (
                  <li key={a.id}>
                    <Link href={a.href} className="flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-muted">
                      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", TONE[a.tone])}>
                        <a.icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{a.title}</span>
                        <span className="block text-xs text-muted-foreground">{a.detail}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Mortality</CardTitle>
            <CardDescription>Deaths per day, all batches</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={chartData}
              xKey="label"
              height={200}
              series={[{ key: "mortality", label: "Deaths", color: "var(--chart-4)", type: "bar" }]}
              summary={`${m.deaths7} deaths in the last 7 days`}
            />
          </CardContent>
        </Card>
        {showMoney ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Revenue vs expenses</CardTitle>
              <CardDescription>Last 6 months, from sales and procurement</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={m.series}
                xKey="month"
                height={200}
                valueFormatter={formatCompactCurrency}
                series={[
                  { key: "revenue", label: "Revenue", color: "var(--chart-1)", type: "bar" },
                  { key: "expenses", label: "Expenses", color: "var(--chart-2)", type: "bar" },
                ]}
                summary="Monthly revenue and expenses for the last 6 months"
              />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Feed consumption</CardTitle>
              <CardDescription>Kilograms per day, all batches</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={chartData}
                xKey="label"
                height={200}
                series={[{ key: "feedKg", label: "Feed (kg)", color: "var(--chart-1)", type: "bar" }]}
                summary={`${formatNumber(m.feed7)} kg of feed in the last 7 days`}
              />
            </CardContent>
          </Card>
        )}
      </div>

      <section aria-labelledby="flocks-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="flocks-heading" className="text-lg font-semibold">
            Active flocks
          </h2>
          <Link href="/batches" className="text-sm font-medium text-primary hover:underline">
            All batches
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {m.batches.map((b) => {
            const age = batchAge(b.arrivalDate);
            const latestLog = db.dailyLogs
              .filter((l) => l.batchId === b.id)
              .reduce<(typeof db.dailyLogs)[number] | null>((a, l) => (!a || l.date > a.date ? l : a), null);
            const laying = isLaying(b, settings);
            const mort = cumulativeMortalityPercent(b);
            return (
              <Link
                key={b.id}
                href={`/batches/${b.id}`}
                className="rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{b.batchCode}</p>
                  <Badge variant={b.type === "LAYER" ? "harvest" : "info"}>{b.type === "LAYER" ? "Layer" : "Broiler"}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {b.breed} · {age.weeks}w {age.days}d
                </p>
                <dl className="tabular mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Birds</dt>
                    <dd className="font-semibold">{formatNumber(b.currentCount)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Mortality</dt>
                    <dd className={cn("font-semibold", mort >= 5 && "text-danger")}>{mort.toFixed(1)}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{laying ? "HDP" : "Last log"}</dt>
                    <dd className="font-semibold">
                      {laying && latestLog
                        ? `${hdpPercent(latestLog.eggsCollected, b.currentCount).toFixed(1)}%`
                        : latestLog
                          ? formatShortDate(latestLog.date)
                          : "—"}
                    </dd>
                  </div>
                </dl>
              </Link>
            );
          })}
        </div>
      </section>
    </Page>
  );
}
