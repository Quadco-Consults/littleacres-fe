"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarDays, isSameMonth, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Syringe,
  Trash2,
} from "lucide-react";
import { useCollection, useDB, newId } from "@/lib/store";
import { activeBatches, vaccinationStatus } from "@/lib/data/metrics";
import type { Vaccination, VaccinationStatus } from "@/lib/data/types";
import { formatCurrency, formatDate, toDateKey } from "@/lib/format";
import { Page, PageHeader, KpiGrid, KpiCard, EmptyState } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VaccinationFormDialog, type VaccinationInput } from "@/components/health/VaccinationFormDialog";

type Row = Vaccination & { status: VaccinationStatus; daysUntil: number };
type StatusFilter = VaccinationStatus | "ALL";

const STATUS_LABEL: Record<StatusFilter, string> = {
  ALL: "All statuses",
  OVERDUE: "Overdue",
  UPCOMING: "Upcoming",
  COMPLETED: "Completed",
};

function StatusBadge({ row }: { row: Row }) {
  if (row.status === "COMPLETED")
    return (
      <Badge variant="success">
        <CheckCircle2 aria-hidden /> Completed
      </Badge>
    );
  if (row.status === "OVERDUE")
    return (
      <Badge variant="danger">
        <AlertCircle aria-hidden /> Overdue
      </Badge>
    );
  if (row.daysUntil <= 3)
    return (
      <Badge variant="warning">
        <Clock aria-hidden /> Due soon
      </Badge>
    );
  return (
    <Badge variant="info">
      <CalendarClock aria-hidden /> Upcoming
    </Badge>
  );
}

function dueText(daysUntil: number) {
  if (daysUntil === 0) return "Due today";
  if (daysUntil === 1) return "Due tomorrow";
  if (daysUntil > 1) return `In ${daysUntil} days`;
  const n = Math.abs(daysUntil);
  return `${n} day${n === 1 ? "" : "s"} overdue`;
}

export default function VaccinationsPage() {
  const [vaccinations, setVaccinations] = useCollection("vaccinations");
  const batches = useDB((db) => db.batches);
  const session = useDB((db) => db.session);
  const confirm = useConfirm();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vaccination | null>(null);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>("ALL");
  const [filterBatch, setFilterBatch] = useState("ALL");

  const today = useMemo(() => new Date(), []);
  const batchOptions = useMemo(() => {
    const active = activeBatches(batches);
    const current = editing ? batches.find((b) => b.id === editing.batchId) : undefined;
    return current && !active.includes(current) ? [...active, current] : active;
  }, [batches, editing]);

  const rows: Row[] = useMemo(
    () =>
      vaccinations.map((v) => ({
        ...v,
        status: vaccinationStatus(v, today),
        daysUntil: differenceInCalendarDays(parseISO(v.scheduledDate), today),
      })),
    [vaccinations, today]
  );

  const stats = useMemo(
    () => ({
      dueWeek: rows.filter((r) => r.status === "UPCOMING" && r.daysUntil <= 7).length,
      overdue: rows.filter((r) => r.status === "OVERDUE").length,
      doneThisMonth: rows.filter(
        (r) => r.status === "COMPLETED" && r.administeredDate && isSameMonth(parseISO(r.administeredDate), today)
      ).length,
      doneTotal: rows.filter((r) => r.status === "COMPLETED").length,
    }),
    [rows, today]
  );

  const filtered = rows.filter(
    (r) => (filterStatus === "ALL" || r.status === filterStatus) && (filterBatch === "ALL" || r.batchId === filterBatch)
  );
  // Overdue first, then soonest due.
  const scheduled = filtered
    .filter((r) => r.status !== "COMPLETED")
    .sort((a, b) =>
      a.status === b.status ? a.scheduledDate.localeCompare(b.scheduledDate) : a.status === "OVERDUE" ? -1 : 1
    );
  const history = filtered
    .filter((r) => r.status === "COMPLETED")
    .sort((a, b) => (b.administeredDate ?? b.scheduledDate).localeCompare(a.administeredDate ?? a.scheduledDate));
  const filtersActive = filterStatus !== "ALL" || filterBatch !== "ALL";

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (v: Vaccination) => {
    setEditing(v);
    setDialogOpen(true);
  };

  const save = (input: VaccinationInput) => {
    const batch = batches.find((b) => b.id === input.batchId);
    const batchCode = batch?.batchCode ?? "";
    if (editing) {
      setVaccinations((prev) =>
        prev.map((v) =>
          v.id === editing.id
            ? { ...v, ...input, batchCode, status: vaccinationStatus({ ...v, ...input }, new Date()) }
            : v
        )
      );
      toast.success("Vaccination updated");
    } else {
      const record: Vaccination = { id: newId("vac"), ...input, batchCode, status: "UPCOMING" };
      record.status = vaccinationStatus(record, new Date());
      setVaccinations((prev) => [...prev, record]);
      toast.success(`${input.vaccineName} scheduled for ${formatDate(input.scheduledDate)}`);
    }
    setDialogOpen(false);
  };

  const markAdministered = (v: Vaccination) => {
    const administeredBy = session?.name ?? "Farm staff";
    const before = v;
    setVaccinations((prev) =>
      prev.map((x) =>
        x.id === v.id ? { ...x, status: "COMPLETED", administeredDate: toDateKey(), administeredBy } : x
      )
    );
    toast.success(`${v.vaccineName} marked administered`, {
      description: `${v.batchCode} · by ${administeredBy}`,
      action: {
        label: "Undo",
        onClick: () => setVaccinations((prev) => prev.map((x) => (x.id === before.id ? before : x))),
      },
    });
  };

  const remove = async (v: Vaccination) => {
    const ok = await confirm({
      title: "Delete vaccination record?",
      description: `${v.vaccineName} for ${v.batchCode} (${formatDate(v.scheduledDate)}) will be removed permanently.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setVaccinations((prev) => prev.filter((x) => x.id !== v.id));
    toast.success("Vaccination deleted");
  };

  const rowActions = (r: Row, withAdminister: boolean) => (
    <>
      {withAdminister && (
        <Button onClick={() => markAdministered(r)} className="gap-1.5 md:h-9 md:px-3">
          <CheckCircle2 aria-hidden /> Mark administered
        </Button>
      )}
      <Button size="icon" variant="ghost" onClick={() => openEdit(r)} aria-label={`Edit ${r.vaccineName} for ${r.batchCode}`}>
        <Pencil />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="text-danger hover:text-danger"
        onClick={() => remove(r)}
        aria-label={`Delete ${r.vaccineName} for ${r.batchCode}`}
      >
        <Trash2 />
      </Button>
    </>
  );

  return (
    <Page>
      <PageHeader
        title="Vaccinations"
        description="Schedule vaccinations by batch and record when they are given."
        actions={
          <Button onClick={openNew} className="gap-2">
            <Plus aria-hidden /> Schedule vaccination
          </Button>
        }
      />

      <KpiGrid>
        <KpiCard label="Overdue" value={stats.overdue} icon={AlertCircle} tone={stats.overdue ? "danger" : "neutral"} hint={stats.overdue ? "Give as soon as possible" : "Nothing overdue"} />
        <KpiCard label="Due in 7 days" value={stats.dueWeek} icon={CalendarClock} tone="info" hint="Upcoming this week" />
        <KpiCard label="Given this month" value={stats.doneThisMonth} icon={CheckCircle2} tone="primary" />
        <KpiCard label="Given (all time)" value={stats.doneTotal} icon={Syringe} tone="neutral" />
      </KpiGrid>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1 space-y-1.5 sm:flex-none">
          <label htmlFor="filter-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <Select value={filterStatus} onValueChange={(v) => setFilterStatus((v as StatusFilter | null) ?? "ALL")}>
            <SelectTrigger id="filter-status" className="w-full sm:w-44">
              <SelectValue>{(v: StatusFilter | null) => STATUS_LABEL[v ?? "ALL"]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-40 flex-1 space-y-1.5 sm:flex-none">
          <label htmlFor="filter-batch" className="text-xs font-medium text-muted-foreground">
            Batch
          </label>
          <Select value={filterBatch} onValueChange={(v) => setFilterBatch(v ?? "ALL")}>
            <SelectTrigger id="filter-batch" className="w-full sm:w-44">
              <SelectValue>
                {(v: string | null) => batches.find((b) => b.id === v)?.batchCode ?? "All batches"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All batches</SelectItem>
              {batches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.batchCode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {filtersActive && (
          <Button
            variant="ghost"
            onClick={() => {
              setFilterStatus("ALL");
              setFilterBatch("ALL");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Syringe}
            title={filtersActive ? "No vaccinations match these filters" : "No vaccinations scheduled"}
            description={
              filtersActive
                ? "Try a different status or batch."
                : "Schedule the first vaccination so the team gets reminded before it is due."
            }
            action={
              filtersActive ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilterStatus("ALL");
                    setFilterBatch("ALL");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openNew} className="gap-2">
                  <Plus aria-hidden /> Schedule vaccination
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {scheduled.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Scheduled</CardTitle>
                <CardDescription>Overdue first, then by due date.</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Phones: cards */}
                <ul className="space-y-3 md:hidden">
                  {scheduled.map((r) => (
                    <li key={r.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{r.vaccineName}</p>
                          <p className="text-sm text-muted-foreground">
                            {r.batchCode} · {formatDate(r.scheduledDate)}
                          </p>
                        </div>
                        <StatusBadge row={r} />
                      </div>
                      <p className={`mt-1 text-sm font-medium ${r.status === "OVERDUE" ? "text-danger" : "text-muted-foreground"}`}>
                        {dueText(r.daysUntil)}
                      </p>
                      {(r.dose || r.cost > 0) && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {[r.dose, r.cost > 0 ? formatCurrency(r.cost) : ""].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2 [&>button:first-child]:flex-1">{rowActions(r, true)}</div>
                    </li>
                  ))}
                </ul>
                {/* Desktop: table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vaccine</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Due date</TableHead>
                        <TableHead>When</TableHead>
                        <TableHead>Dose</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scheduled.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{r.vaccineName}</TableCell>
                          <TableCell>{r.batchCode}</TableCell>
                          <TableCell className="tabular">{formatDate(r.scheduledDate)}</TableCell>
                          <TableCell className={r.status === "OVERDUE" ? "font-medium text-danger" : "text-muted-foreground"}>
                            {dueText(r.daysUntil)}
                          </TableCell>
                          <TableCell className="max-w-44 truncate text-muted-foreground" title={r.dose}>
                            {r.dose || "—"}
                          </TableCell>
                          <TableCell className="tabular text-right">{formatCurrency(r.cost)}</TableCell>
                          <TableCell>
                            <StatusBadge row={r} />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">{rowActions(r, true)}</div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {history.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">History</CardTitle>
                <CardDescription>Vaccinations already given, newest first.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 md:hidden">
                  {history.map((r) => (
                    <li key={r.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{r.vaccineName}</p>
                          <p className="text-sm text-muted-foreground">
                            {r.batchCode} · {formatDate(r.administeredDate ?? r.scheduledDate)}
                          </p>
                        </div>
                        <StatusBadge row={r} />
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[r.administeredBy && `By ${r.administeredBy}`, r.dose, r.cost > 0 ? formatCurrency(r.cost) : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {r.notes && <p className="mt-1 text-sm text-muted-foreground">{r.notes}</p>}
                      <div className="mt-2 flex justify-end gap-1">{rowActions(r, false)}</div>
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Given on</TableHead>
                        <TableHead>Vaccine</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Given by</TableHead>
                        <TableHead>Dose</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="tabular font-medium">
                            {formatDate(r.administeredDate ?? r.scheduledDate)}
                          </TableCell>
                          <TableCell>{r.vaccineName}</TableCell>
                          <TableCell>{r.batchCode}</TableCell>
                          <TableCell>{r.administeredBy || "—"}</TableCell>
                          <TableCell className="max-w-44 truncate text-muted-foreground" title={r.dose}>
                            {r.dose || "—"}
                          </TableCell>
                          <TableCell className="tabular text-right">{formatCurrency(r.cost)}</TableCell>
                          <TableCell className="max-w-52 truncate text-muted-foreground" title={r.notes}>
                            {r.notes || "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">{rowActions(r, false)}</div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Card className="bg-info-soft/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertCircle className="size-4 text-info" aria-hidden /> Good practice
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Schedule vaccinations at least 7 days ahead so vaccine can be bought and stored cold.</li>
            <li>Newcastle Disease (NCD) needs repeat doses — keep to the schedule.</li>
            <li>Gumboro vaccination is critical between 10 and 14 days of age.</li>
            <li>Marek&apos;s Disease vaccine must be given on day 1 to be effective.</li>
            <li>Record the vaccine lot number and expiry in the notes.</li>
            <li>Watch birds for 24–48 hours after vaccination for reactions.</li>
          </ul>
        </CardContent>
      </Card>

      <VaccinationFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vaccination={editing}
        batches={batchOptions}
        onSave={save}
      />
    </Page>
  );
}
