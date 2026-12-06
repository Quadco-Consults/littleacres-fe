"use client";

import { useMemo, useState } from "react";
import { isSameMonth, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  PackageCheck,
  Plus,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { newId, updateDB, useCollection, useDB } from "@/lib/store";
import { formatDate, formatNumber } from "@/lib/format";
import type { Reconciliation } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NetVarianceBadge, VarianceDisplay, signedCurrency } from "@/components/stores/StockBadges";
import { StockCountForm, type CountSubmission } from "@/components/stores/StockCountForm";
import { categoryLabel } from "@/components/stores/InventoryDialogs";
import { syncValue } from "@/components/stores/stockMath";

type StatusFilter = "ALL" | "PENDING_REVIEW" | "COMPLETED";

function qty(n: number) {
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
}

function summarise(rec: Reconciliation) {
  const off = rec.lines.filter((l) => l.variance !== 0);
  const shortage = rec.lines.filter((l) => l.variance < 0).reduce((s, l) => s + l.varianceValue, 0);
  const net = rec.lines.reduce((s, l) => s + l.varianceValue, 0);
  return { off, shortage, net };
}

function StatusBadge({ status }: { status: Reconciliation["status"] }) {
  return status === "COMPLETED" ? (
    <Badge variant="success">
      <CheckCircle2 aria-hidden />
      Applied
    </Badge>
  ) : (
    <Badge variant="warning">
      <AlertCircle aria-hidden />
      Not applied
    </Badge>
  );
}

/** Apply a count's physical figures to inventory in one write and mark it completed. */
function applyCount(recId: string) {
  let applied = 0;
  updateDB((db) => {
    const rec = db.reconciliations.find((r) => r.id === recId);
    if (!rec) return db;
    const counts = new Map(rec.lines.map((l) => [l.itemId, l.physicalCount]));
    const inventory = db.inventory.map((i) => {
      const physical = counts.get(i.id);
      if (physical === undefined) return i;
      applied += 1;
      return syncValue({ ...i, currentStock: physical });
    });
    return {
      ...db,
      inventory,
      reconciliations: db.reconciliations.map((r) => (r.id === recId ? { ...r, status: "COMPLETED" as const } : r)),
    };
  });
  return applied;
}

export default function ReconciliationPage() {
  const [reconciliations, setReconciliations] = useCollection("reconciliations");
  const inventory = useDB((db) => db.inventory);
  const session = useDB((db) => db.session);
  const confirm = useConfirm();

  const [counting, setCounting] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);

  const history = useMemo(
    () =>
      [...reconciliations].sort(
        (a, b) => b.date.localeCompare(a.date) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [reconciliations]
  );
  const visible = useMemo(() => history.filter((r) => filter === "ALL" || r.status === filter), [history, filter]);

  const stats = useMemo(() => {
    const last = history[0];
    const now = new Date();
    const thisMonth = history.filter((r) => isSameMonth(parseISO(r.date), now));
    return {
      last,
      lastNet: last ? summarise(last).net : 0,
      monthShortage: thisMonth.reduce((s, r) => s + summarise(r).shortage, 0),
      monthCount: thisMonth.length,
      pending: history.filter((r) => r.status === "PENDING_REVIEW").length,
    };
  }, [history]);

  /** Items whose stock moved since the count, so applying would overwrite newer usage/deliveries. */
  const driftFor = (rec: Reconciliation) =>
    rec.lines.filter((l) => {
      const now = inventory.find((i) => i.id === l.itemId);
      return now && now.currentStock !== l.systemStock;
    });

  const offerApply = async (rec: Reconciliation) => {
    const { off, net } = summarise(rec);
    const drift = driftFor(rec);
    const ok = await confirm({
      title: "Apply physical counts to inventory?",
      description: (
        <>
          {off.length} {off.length === 1 ? "item" : "items"} will be set to the counted figure (net{" "}
          <strong>{signedCurrency(net)}</strong>).
          {drift.length > 0 &&
            ` ${drift.length} ${drift.length === 1 ? "item has" : "items have"} changed since this count; ${drift.length === 1 ? "it" : "they"} will be overwritten.`}
        </>
      ),
      confirmLabel: "Apply to inventory",
      cancelLabel: "Not now",
    });
    if (!ok) return false;
    const n = applyCount(rec.id);
    toast.success(`Inventory updated from count of ${formatDate(rec.date)}`, {
      description: `${n} ${n === 1 ? "item" : "items"} set to the physical count.`,
    });
    return true;
  };

  const complete = async (count: CountSubmission) => {
    const hasVariance = count.lines.some((l) => l.variance !== 0);
    const rec: Reconciliation = {
      id: newId("rec"),
      date: count.date,
      performedBy: session?.name ?? "Unknown",
      lines: count.lines,
      notes: count.notes,
      status: hasVariance ? "PENDING_REVIEW" : "COMPLETED",
      createdAt: new Date(),
    };
    setReconciliations((prev) => [rec, ...prev]);
    setCounting(false);
    setExpanded(rec.id);
    const { off, net } = summarise(rec);
    if (!hasVariance) {
      toast.success("Count saved — every item matches the system");
      return;
    }
    toast[net < 0 ? "warning" : "success"](
      `Count saved: ${off.length} ${off.length === 1 ? "item" : "items"} off, net ${signedCurrency(net)}`
    );
    const applied = await offerApply(rec);
    if (!applied) toast.info("Count kept as not applied. Apply it from the history when ready.");
  };

  const remove = async (rec: Reconciliation) => {
    const ok = await confirm({
      title: `Delete the count of ${formatDate(rec.date)}?`,
      description:
        rec.status === "COMPLETED"
          ? "The record is removed. Stock levels already applied to inventory are not changed."
          : "The record and its counts are removed. Inventory is not changed.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setReconciliations((prev) => prev.filter((r) => r.id !== rec.id));
    toast.success("Stock count deleted");
  };

  return (
    <Page>
      <PageHeader
        title="Stock count"
        description="Compare physical stock with the system and catch shortages early."
        meta={
          stats.pending > 0 ? (
            <Badge variant="warning">
              <AlertCircle aria-hidden />
              {stats.pending} not applied
            </Badge>
          ) : undefined
        }
        actions={
          !counting && (
            <Button onClick={() => setCounting(true)} disabled={inventory.length === 0}>
              <Plus aria-hidden />
              New stock count
            </Button>
          )
        }
      />

      <KpiGrid>
        <KpiCard
          label="Last count"
          value={stats.last ? formatDate(stats.last.date) : "Never"}
          icon={Calendar}
          tone="info"
          hint={stats.last ? `by ${stats.last.performedBy}` : "Start your first count"}
        />
        <KpiCard
          label="Last count variance"
          value={stats.last ? signedCurrency(stats.lastNet) : "—"}
          icon={TrendingDown}
          tone={stats.lastNet < 0 ? "danger" : stats.lastNet > 0 ? "primary" : "neutral"}
          hint={stats.lastNet < 0 ? "net shortage" : stats.lastNet > 0 ? "net surplus" : "balanced"}
        />
        <KpiCard
          label="Shortages this month"
          value={signedCurrency(stats.monthShortage)}
          icon={AlertCircle}
          tone={stats.monthShortage < 0 ? "danger" : "neutral"}
          hint="value of missing stock"
        />
        <KpiCard
          label="Counts this month"
          value={stats.monthCount}
          icon={ClipboardCheck}
          hint={stats.pending ? `${stats.pending} not applied` : "all applied"}
          tone={stats.pending ? "warning" : "primary"}
        />
      </KpiGrid>

      {counting && (
        <StockCountForm inventory={inventory} onCancel={() => setCounting(false)} onSubmit={complete} />
      )}

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Count history</CardTitle>
            <CardDescription>Open a count to see each item&apos;s variance.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter counts">
            {(
              [
                ["ALL", "All"],
                ["PENDING_REVIEW", "Not applied"],
                ["COMPLETED", "Applied"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:h-9",
                  filter === value
                    ? "border-primary bg-secondary text-primary"
                    : "border-border bg-card text-foreground hover:bg-muted"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No stock counts yet"
              description="Count feed, medicine and supplies regularly so shortages show up the same week."
              action={
                !counting && (
                  <Button onClick={() => setCounting(true)} disabled={inventory.length === 0}>
                    <Plus aria-hidden />
                    New stock count
                  </Button>
                )
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No counts match"
              action={
                <Button variant="outline" onClick={() => setFilter("ALL")}>
                  Show all
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {visible.map((rec) => {
                const { off, net } = summarise(rec);
                const open = expanded === rec.id;
                const lines = [...rec.lines].sort((a, b) => a.varianceValue - b.varianceValue);
                return (
                  <li key={rec.id} className="rounded-xl border bg-card">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setExpanded(open ? null : rec.id)}
                      className="flex w-full flex-col gap-3 rounded-xl p-4 text-left transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{formatDate(rec.date)}</p>
                        <p className="text-sm text-muted-foreground">
                          {rec.lines.length} items counted · {off.length} off · by {rec.performedBy}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <NetVarianceBadge value={net} />
                        <StatusBadge status={rec.status} />
                        <ChevronDown
                          className={cn("ml-auto size-5 text-muted-foreground transition-transform", open && "rotate-180")}
                          aria-hidden
                        />
                      </div>
                    </button>

                    {open && (
                      <div className="space-y-4 border-t p-4">
                        {rec.notes && <p className="text-sm text-muted-foreground">{rec.notes}</p>}
                        {off.length === 0 && (
                          <p className="flex items-center gap-2 rounded-lg bg-success-soft p-3 text-sm text-success">
                            <CheckCircle2 className="size-4" aria-hidden />
                            Every item matched the system.
                          </p>
                        )}

                        <ul className="divide-y rounded-lg border md:hidden">
                          {lines.map((l) => (
                            <li
                              key={l.itemId}
                              className={cn("flex items-start justify-between gap-3 p-3", l.variance < 0 && "bg-danger-soft/60")}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground">{l.itemName}</p>
                                <p className="tabular text-xs text-muted-foreground">
                                  System {qty(l.systemStock)} · counted {qty(l.physicalCount)} {l.unit}
                                </p>
                                {l.notes && <p className="mt-1 text-xs text-muted-foreground">{l.notes}</p>}
                              </div>
                              <VarianceDisplay units={l.variance} unit={l.unit} value={l.varianceValue} />
                            </li>
                          ))}
                        </ul>

                        <div className="hidden md:block">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead className="text-right">System</TableHead>
                                <TableHead className="text-right">Counted</TableHead>
                                <TableHead className="text-right">Variance</TableHead>
                                <TableHead>Reason</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {lines.map((l) => (
                                <TableRow key={l.itemId} className={cn(l.variance < 0 && "bg-danger-soft/60")}>
                                  <TableCell>
                                    <p className="font-medium text-foreground">{l.itemName}</p>
                                    <p className="text-xs text-muted-foreground">{categoryLabel(l.category)}</p>
                                  </TableCell>
                                  <TableCell className="tabular text-right">
                                    {qty(l.systemStock)} {l.unit}
                                  </TableCell>
                                  <TableCell className="tabular text-right">
                                    {qty(l.physicalCount)} {l.unit}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <VarianceDisplay units={l.variance} unit={l.unit} value={l.varianceValue} />
                                  </TableCell>
                                  <TableCell className="max-w-xs text-sm text-muted-foreground">{l.notes || "—"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                          <Button variant="outline" onClick={() => remove(rec)}>
                            <Trash2 aria-hidden />
                            Delete
                          </Button>
                          {rec.status === "PENDING_REVIEW" && (
                            <Button onClick={() => offerApply(rec)}>
                              <PackageCheck aria-hidden />
                              Apply to inventory
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
