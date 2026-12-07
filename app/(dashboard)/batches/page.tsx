"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bird, ChevronRight, Egg, MoreVertical, Pencil, Plus, Skull, Trash2 } from "lucide-react";
import { Page, PageHeader, KpiCard, KpiGrid, EmptyState } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { BatchFormDialog } from "@/components/poultry/BatchFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { updateDB, useDB } from "@/lib/store";
import { canAccess } from "@/lib/nav";
import { batchAge, cumulativeMortalityPercent, hdpPercent, isLaying } from "@/lib/data/metrics";
import { formatDate, formatNumber } from "@/lib/format";
import type { Batch } from "@/lib/data/types";

type Filter = "ACTIVE" | "LAYER" | "BROILER" | "ALL";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "LAYER", label: "Layers" },
  { value: "BROILER", label: "Broilers" },
  { value: "ALL", label: "All, incl. closed" },
];

const STATUS: Record<string, { label: string; variant: "success" | "neutral" | "info" }> = {
  ACTIVE: { label: "Active", variant: "success" },
  SOLD: { label: "Sold", variant: "info" },
  CLOSED: { label: "Closed", variant: "neutral" },
};

export default function BatchesPage() {
  const batches = useDB((d) => d.batches);
  const dailyLogs = useDB((d) => d.dailyLogs);
  const settings = useDB((d) => d.settings);
  const role = useDB((d) => d.session!.role);
  const canEdit = role === "OWNER" || role === "MANAGER";
  const confirm = useConfirm();

  const [filter, setFilter] = useState<Filter>("ACTIVE");
  const [dialog, setDialog] = useState<{ open: boolean; batch?: Batch; key: number }>({ open: false, key: 0 });

  const latestLog = useMemo(() => {
    const map = new Map<string, (typeof dailyLogs)[number]>();
    for (const l of dailyLogs) {
      const cur = map.get(l.batchId);
      if (!cur || l.date > cur.date) map.set(l.batchId, l);
    }
    return map;
  }, [dailyLogs]);

  const active = batches.filter((b) => b.status === "ACTIVE");
  const visible = batches
    .filter((b) =>
      filter === "ALL" ? true : filter === "ACTIVE" ? b.status === "ACTIVE" : b.status === "ACTIVE" && b.type === filter
    )
    .sort((a, b) => +b.arrivalDate - +a.arrivalDate);

  const birds = active.reduce((t, b) => t + b.currentCount, 0);
  const layers = active.filter((b) => b.type === "LAYER").reduce((t, b) => t + b.currentCount, 0);
  const broilers = birds - layers;
  const deaths = active.reduce((t, b) => t + (b.initialCount - b.currentCount), 0);
  const received = active.reduce((t, b) => t + b.initialCount, 0);

  const openDialog = (batch?: Batch) => setDialog((d) => ({ open: true, batch, key: d.key + 1 }));

  const remove = async (b: Batch) => {
    const logs = dailyLogs.filter((l) => l.batchId === b.id).length;
    const ok = await confirm({
      title: `Delete ${b.batchCode}?`,
      description: logs
        ? `This also deletes ${logs} daily log entries for this batch. To keep history, edit the batch and set its status to Closed instead.`
        : "This can’t be undone.",
      confirmLabel: "Delete batch",
      destructive: true,
    });
    if (!ok) return;
    updateDB((db) => ({
      ...db,
      batches: db.batches.filter((x) => x.id !== b.id),
      dailyLogs: db.dailyLogs.filter((l) => l.batchId !== b.id),
    }));
    toast.success(`${b.batchCode} deleted`);
  };

  const metrics = (b: Batch) => {
    const log = latestLog.get(b.id);
    return {
      age: batchAge(b.arrivalDate),
      mortality: cumulativeMortalityPercent(b),
      laying: isLaying(b, settings),
      hdp: log && isLaying(b, settings) ? hdpPercent(log.eggsCollected, b.currentCount) : null,
      log,
    };
  };

  const RowMenu = ({ b }: { b: Batch }) =>
    canEdit ? (
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:size-9"
          aria-label={`Actions for ${b.batchCode}`}
        >
          <MoreVertical className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => openDialog(b)}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => remove(b)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  return (
    <Page>
      <PageHeader
        title="Batches"
        description="Every flock on the farm, with live counts from the daily log."
        actions={
          canEdit && (
            <Button onClick={() => openDialog()}>
              <Plus aria-hidden /> New batch
            </Button>
          )
        }
      />

      <KpiGrid>
        <KpiCard label="Birds alive" value={formatNumber(birds)} icon={Bird} hint={`${active.length} active batches`} />
        <KpiCard label="Layers" value={formatNumber(layers)} icon={Egg} tone="harvest" />
        <KpiCard label="Broilers" value={formatNumber(broilers)} icon={Bird} tone="info" />
        <KpiCard
          label="Lifetime mortality"
          value={received ? `${((deaths / received) * 100).toFixed(1)}%` : "—"}
          icon={Skull}
          tone="danger"
          hint={`${formatNumber(deaths)} birds`}
        />
      </KpiGrid>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter batches">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
              filter === f.value ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bird}
            title="No batches here"
            description={filter === "ACTIVE" ? "Register a flock when it arrives to start the daily log." : "Try another filter."}
            action={
              canEdit && (
                <Button onClick={() => openDialog()}>
                  <Plus aria-hidden /> New batch
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Phones: cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((b) => {
              const x = metrics(b);
              return (
                <li key={b.id} className="flex items-stretch rounded-xl border bg-card shadow-xs">
                  <Link href={`/batches/${b.id}`} className="min-w-0 flex-1 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{b.batchCode}</span>
                      <Badge variant={b.type === "LAYER" ? "harvest" : "info"}>{b.type === "LAYER" ? "Layer" : "Broiler"}</Badge>
                      {b.status !== "ACTIVE" && <Badge variant={STATUS[b.status]?.variant ?? "neutral"}>{STATUS[b.status]?.label ?? b.status}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {b.breed} · {x.age.weeks}w {x.age.days}d
                    </p>
                    <dl className="tabular mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <dt className="text-xs text-muted-foreground">Birds</dt>
                        <dd className="font-semibold">{formatNumber(b.currentCount)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Mortality</dt>
                        <dd className={cn("font-semibold", x.mortality >= 5 && "text-danger")}>{x.mortality.toFixed(1)}%</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">HDP</dt>
                        <dd className="font-semibold">{x.hdp !== null ? `${x.hdp.toFixed(1)}%` : "—"}</dd>
                      </div>
                    </dl>
                  </Link>
                  <div className="flex flex-col items-center justify-between py-2 pr-2">
                    <RowMenu b={b} />
                    <ChevronRight className="mb-2 size-4 text-muted-foreground" aria-hidden />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablet & desktop: table */}
          <Card className="hidden py-0 md:flex">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch</TableHead>
                  <TableHead>Breed</TableHead>
                  <TableHead>Arrived</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Alive</TableHead>
                  <TableHead className="text-right">Mortality</TableHead>
                  <TableHead className="text-right">HDP</TableHead>
                  <TableHead>Last log</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((b) => {
                  const x = metrics(b);
                  return (
                    <TableRow key={b.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link href={`/batches/${b.id}`} className="font-semibold text-foreground hover:text-primary hover:underline">
                            {b.batchCode}
                          </Link>
                          <Badge variant={b.type === "LAYER" ? "harvest" : "info"}>{b.type === "LAYER" ? "Layer" : "Broiler"}</Badge>
                          {b.status !== "ACTIVE" && (
                            <Badge variant={STATUS[b.status]?.variant ?? "neutral"}>{STATUS[b.status]?.label ?? b.status}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{b.breed}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(b.arrivalDate)}</TableCell>
                      <TableCell>
                        {x.age.weeks}w {x.age.days}d
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(b.initialCount)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatNumber(b.currentCount)}</TableCell>
                      <TableCell className={cn("text-right", x.mortality >= 5 && "font-semibold text-danger")}>
                        {x.mortality.toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right">{x.hdp !== null ? `${x.hdp.toFixed(1)}%` : <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-muted-foreground">{x.log ? formatDate(x.log.date) : "Never"}</TableCell>
                      <TableCell className="w-12 text-right">
                        <RowMenu b={b} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {canAccess(role, "/batches") && (
        <BatchFormDialog key={dialog.key} open={dialog.open} batch={dialog.batch} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
      )}
    </Page>
  );
}
