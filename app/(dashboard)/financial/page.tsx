"use client";

import { useMemo } from "react";
import Link from "next/link";
import { isSameMonth, isSameYear, subMonths } from "date-fns";
import { ArrowRight, Banknote, HandCoins, Percent, PiggyBank, Receipt, Target, Wallet } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDB } from "@/lib/store";
import { monthlySeries, monthTotals, percentChange } from "@/lib/data/metrics";
import type { ProcurementItem, Sale } from "@/lib/data/types";
import { formatCompactCurrency, formatCurrency, formatDate, formatPercent } from "@/lib/format";
import { Page, PageHeader, KpiGrid, KpiCard, EmptyState } from "@/components/shared/Page";
import { ChartCard, CHART } from "@/components/reports/ChartCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const SALE_TYPE_LABEL: Record<Sale["type"], string> = { EGGS: "Egg sales", BIRDS: "Bird sales" };
const SALE_TYPE_COLOR: Record<Sale["type"], string> = { EGGS: "var(--chart-2)", BIRDS: "var(--chart-1)" };

function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const margin = (v: { revenue: number; profit: number }) => (v.revenue ? (v.profit / v.revenue) * 100 : 0);

function OutstandingList<T extends { id: string; date: Date; totalAmount: number }>({
  title,
  description,
  items,
  name,
  href,
  linkLabel,
  emptyText,
  icon,
}: {
  title: string;
  description: string;
  items: T[];
  name: (item: T) => string;
  href: string;
  linkLabel: string;
  emptyText: string;
  icon: typeof Receipt;
}) {
  const total = items.reduce((t, i) => t + i.totalAmount, 0);
  const shown = [...items].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 5);
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <p className="tabular text-right text-lg font-semibold text-foreground">{formatCurrency(total)}</p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={icon} title="All settled" description={emptyText} className="py-6" />
        ) : (
          <>
            <ul className="divide-y">
              {shown.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{name(i)}</p>
                    <p className="text-muted-foreground">{formatDate(i.date)}</p>
                  </div>
                  <span className="tabular shrink-0 font-medium">{formatCurrency(i.totalAmount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                {items.length} open item{items.length === 1 ? "" : "s"}
                {items.length > shown.length ? `, oldest ${shown.length} shown` : ""}
              </span>
              <Button variant="ghost" render={<Link href={href} />} nativeButton={false} className="gap-1.5">
                {linkLabel} <ArrowRight aria-hidden />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function FinancialPage() {
  const sales = useDB((db) => db.sales);
  const procurement = useDB((db) => db.procurement);
  const today = useMemo(() => new Date(), []);

  const data = useMemo(() => {
    const thisMonth = monthTotals(sales, procurement, today);
    const lastMonth = monthTotals(sales, procurement, subMonths(today, 1));
    const ytdSales = sales.filter((s) => isSameYear(s.date, today)).reduce((t, s) => t + s.totalAmount, 0);
    const ytdCosts = procurement
      .filter((p) => isSameYear(p.date, today) && p.status !== "CANCELLED")
      .reduce((t, p) => t + p.totalAmount, 0);
    const ytd = { revenue: ytdSales, expenses: ytdCosts, profit: ytdSales - ytdCosts };

    const monthSales = sales.filter((s) => isSameMonth(s.date, today));
    const revenueByType = (Object.keys(SALE_TYPE_LABEL) as Sale["type"][])
      .map((type) => ({
        type,
        amount: monthSales.filter((s) => s.type === type).reduce((t, s) => t + s.totalAmount, 0),
      }))
      .filter((r) => r.amount > 0);

    const expenseMap = new Map<string, number>();
    for (const p of procurement) {
      if (!isSameMonth(p.date, today) || p.status === "CANCELLED") continue;
      const key = titleCase(p.category);
      expenseMap.set(key, (expenseMap.get(key) ?? 0) + p.totalAmount);
    }
    const expensesByCategory = [...expenseMap.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      thisMonth,
      lastMonth,
      ytd,
      trend: monthlySeries(sales, procurement, 6, today),
      revenueByType,
      expensesByCategory,
      receivables: sales.filter((s) => s.status === "PENDING"),
      payables: procurement.filter((p) => p.paymentStatus === "PENDING" && p.status !== "CANCELLED"),
    };
  }, [sales, procurement, today]);

  const { thisMonth, lastMonth, ytd, trend } = data;
  const monthName = today.toLocaleString("en-NG", { month: "long" });
  const trendHasData = trend.some((m) => m.revenue || m.expenses);
  const thisMargin = margin(thisMonth);
  const lastMargin = margin(lastMonth);
  const revenueTotal = data.revenueByType.reduce((t, r) => t + r.amount, 0);

  return (
    <Page>
      <PageHeader
        title="Financial overview"
        description={`Revenue from sales and spending from procurement. ${monthName} compared with last month.`}
      />

      <KpiGrid>
        <KpiCard
          label="Revenue this month"
          value={formatCompactCurrency(thisMonth.revenue)}
          icon={Banknote}
          tone="primary"
          trend={{ value: percentChange(thisMonth.revenue, lastMonth.revenue), label: "vs last month" }}
          hint={formatCurrency(thisMonth.revenue)}
          href="/sales"
        />
        <KpiCard
          label="Expenses this month"
          value={formatCompactCurrency(thisMonth.expenses)}
          icon={Wallet}
          tone="warning"
          trend={{ value: percentChange(thisMonth.expenses, lastMonth.expenses), label: "vs last month", goodWhen: "down" }}
          hint={formatCurrency(thisMonth.expenses)}
          href="/procurement"
        />
        <KpiCard
          label="Profit this month"
          value={formatCompactCurrency(thisMonth.profit)}
          icon={PiggyBank}
          tone={thisMonth.profit < 0 ? "danger" : "info"}
          trend={
            lastMonth.profit
              ? {
                  value: ((thisMonth.profit - lastMonth.profit) / Math.abs(lastMonth.profit)) * 100,
                  label: "vs last month",
                }
              : undefined
          }
          hint={formatCurrency(thisMonth.profit)}
        />
        <KpiCard
          label="Profit margin"
          value={thisMonth.revenue ? formatPercent(thisMargin) : "—"}
          icon={Percent}
          tone="harvest"
          hint={`Last month ${lastMonth.revenue ? formatPercent(lastMargin) : "—"}`}
        />
      </KpiGrid>

      <KpiGrid className="lg:grid-cols-3">
        <KpiCard
          label={`Year to date profit (${today.getFullYear()})`}
          value={formatCompactCurrency(ytd.profit)}
          icon={Target}
          tone={ytd.profit < 0 ? "danger" : "primary"}
          hint={ytd.revenue ? `${formatPercent(margin(ytd))} margin on ${formatCompactCurrency(ytd.revenue)}` : "No sales yet"}
        />
        <KpiCard
          label="Receivables"
          value={formatCompactCurrency(data.receivables.reduce((t, s) => t + s.totalAmount, 0))}
          icon={HandCoins}
          tone={data.receivables.length ? "warning" : "neutral"}
          hint={`${data.receivables.length} unpaid sale${data.receivables.length === 1 ? "" : "s"}`}
        />
        <KpiCard
          label="Payables"
          value={formatCompactCurrency(data.payables.reduce((t, p) => t + p.totalAmount, 0))}
          icon={Receipt}
          tone={data.payables.length ? "danger" : "neutral"}
          hint={`${data.payables.length} unpaid purchase${data.payables.length === 1 ? "" : "s"}`}
        />
      </KpiGrid>

      <ChartCard
        title="6-month trend"
        description="Revenue and expenses per month, with profit"
        summary={trend
          .map((m) => `${m.month}: revenue ${formatCurrency(m.revenue)}, expenses ${formatCurrency(m.expenses)}`)
          .join("; ")}
        empty={!trendHasData}
        emptyText="No sales or purchases recorded in the last 6 months."
        height={320}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={trend} margin={{ top: 8, right: 8, bottom: 16, left: 8 }}>
            <CartesianGrid {...CHART.grid} />
            <XAxis
              dataKey="month"
              tick={CHART.tick}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              label={{ value: "Month", position: "insideBottom", offset: -10, ...CHART.axisLabel }}
            />
            <YAxis
              tick={CHART.tick}
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(v: number) => formatCompactCurrency(v)}
              label={{ value: "Amount (₦)", angle: -90, position: "insideLeft", ...CHART.axisLabel }}
            />
            <Tooltip
              contentStyle={CHART.tooltip}
              labelStyle={CHART.tooltipLabel}
              cursor={CHART.cursor}
              formatter={(v) => formatCurrency(Number(v))}
            />
            <Legend verticalAlign="top" height={28} wrapperStyle={CHART.legend} />
            <Bar dataKey="revenue" name="Revenue" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
            <Line type="monotone" dataKey="profit" name="Profit" stroke="var(--chart-3)" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by sale type</CardTitle>
            <CardDescription>{monthName} so far</CardDescription>
          </CardHeader>
          <CardContent>
            {data.revenueByType.length === 0 ? (
              <EmptyState
                icon={Banknote}
                title={`No sales in ${monthName} yet`}
                description="Sales recorded this month will show here."
                action={
                  <Button variant="outline" render={<Link href="/sales" />} nativeButton={false}>
                    Go to sales
                  </Button>
                }
                className="py-6"
              />
            ) : (
              <ul className="space-y-4">
                {data.revenueByType.map((r) => {
                  const pct = revenueTotal ? (r.amount / revenueTotal) * 100 : 0;
                  return (
                    <li key={r.type} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-foreground">{SALE_TYPE_LABEL[r.type]}</span>
                        <span className="tabular font-semibold">{formatCurrency(r.amount)}</span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-muted"
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(pct)}
                        aria-label={`${SALE_TYPE_LABEL[r.type]} share of revenue`}
                      >
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: SALE_TYPE_COLOR[r.type] }} />
                      </div>
                      <p className="text-xs text-muted-foreground">{formatPercent(pct)} of revenue</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <ChartCard
          title="Expenses by category"
          description={`${monthName} so far, excluding cancelled orders`}
          summary={data.expensesByCategory.map((e) => `${e.category}: ${formatCurrency(e.amount)}`).join("; ")}
          empty={data.expensesByCategory.length === 0}
          emptyText={`No purchases recorded in ${monthName} yet.`}
          height={Math.max(160, data.expensesByCategory.length * 48 + 48)}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.expensesByCategory} layout="vertical" margin={{ top: 0, right: 16, bottom: 16, left: 8 }}>
              <CartesianGrid {...CHART.grid} vertical horizontal={false} />
              <XAxis
                type="number"
                tick={CHART.tick}
                tickLine={false}
                axisLine={{ stroke: "var(--border)" }}
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                label={{ value: "Amount (₦)", position: "insideBottom", offset: -10, ...CHART.axisLabel }}
              />
              <YAxis type="category" dataKey="category" tick={CHART.tick} tickLine={false} axisLine={false} width={84} />
              <Tooltip
                contentStyle={CHART.tooltip}
                labelStyle={CHART.tooltipLabel}
                cursor={CHART.cursor}
                formatter={(v) => formatCurrency(Number(v))}
              />
              <Bar dataKey="amount" name="Spent" fill="var(--chart-4)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <OutstandingList<Sale>
          title="Outstanding receivables"
          description="Sales awaiting payment, oldest first"
          items={data.receivables}
          name={(s) => `${s.customer} · ${SALE_TYPE_LABEL[s.type]}`}
          href="/sales"
          linkLabel="View sales"
          emptyText="Every sale has been paid."
          icon={HandCoins}
        />
        <OutstandingList<ProcurementItem>
          title="Outstanding payables"
          description="Purchases not yet paid, oldest first"
          items={data.payables}
          name={(p) => `${p.supplier} · ${p.item}`}
          href="/procurement"
          linkLabel="View procurement"
          emptyText="No unpaid supplier invoices."
          icon={Receipt}
        />
      </div>
    </Page>
  );
}
