"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Droplets, Milk, Plus } from "lucide-react";
import { toast } from "sonner";
import { newId, useCollection } from "@/lib/store";
import type { Livestock, MilkRecord } from "@/lib/data/types";
import { formatDate, formatNumber, formatShortDate, toDateKey } from "@/lib/format";
import { EmptyState, Field, KpiCard, KpiGrid } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { TrendChart } from "@/components/charts/TrendChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OptionSelect } from "./OptionSelect";
import { FormDialog, RecordActions, SectionCard } from "./parts";
import { QUALITY_LABELS, QUALITY_TONE, byDateDesc, displayName, fromDateKey, milkTotal } from "./utils";

export function MilkTab({ animal }: { animal: Livestock }) {
  const [allRecords, setRecords] = useCollection("milkRecords");
  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MilkRecord | undefined>();

  const records = useMemo(
    () => allRecords.filter((r) => r.livestockId === animal.id).sort(byDateDesc((r) => r.date)),
    [allRecords, animal.id]
  );
  const total7 = milkTotal(allRecords, animal.id, 7);
  const total30 = milkTotal(allRecords, animal.id, 30);
  const chartData = records
    .slice(0, 14)
    .reverse()
    .map((r) => ({ date: formatShortDate(r.date), milk: r.totalYield }));

  const openAdd = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };
  const openEdit = (record: MilkRecord) => {
    setEditing(record);
    setDialogOpen(true);
  };
  const remove = async (record: MilkRecord) => {
    const ok = await confirm({
      title: "Delete milk record?",
      description: `${formatNumber(record.totalYield, 1)} L on ${formatDate(record.date)} will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setRecords((prev) => prev.filter((r) => r.id !== record.id));
    toast.success("Milk record deleted");
  };

  const addButton = (
    <Button size="sm" onClick={openAdd}>
      <Plus /> Log milk
    </Button>
  );

  return (
    <div className="space-y-4">
      <KpiGrid className="lg:grid-cols-3">
        <KpiCard label="Last 7 days" value={`${formatNumber(total7, 1)} L`} icon={Milk} tone="info" hint={`Avg ${formatNumber(total7 / 7, 1)} L/day`} />
        <KpiCard label="Last 30 days" value={`${formatNumber(total30, 1)} L`} icon={Droplets} tone="info" hint={`Avg ${formatNumber(total30 / 30, 1)} L/day`} />
        <KpiCard label="Records" value={formatNumber(records.length)} icon={CalendarDays} tone="neutral" hint="Daily entries" />
      </KpiGrid>

      {chartData.length > 1 && (
        <SectionCard title="Daily yield" description="Last 14 recorded days">
          <TrendChart
            data={chartData}
            xKey="date"
            series={[{ key: "milk", label: "Milk (L)", color: "var(--chart-3)", type: "bar" }]}
            valueFormatter={(v) => `${formatNumber(v, 1)} L`}
            summary={`Daily milk yield for ${displayName(animal)} over the last ${chartData.length} recorded days`}
          />
        </SectionCard>
      )}

      <SectionCard title="Milk records" action={addButton} flush>
        {records.length === 0 ? (
          <EmptyState
            icon={Milk}
            title="No milk records yet"
            description="Log morning and evening yields to track production."
            action={addButton}
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {records.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">{formatDate(r.date)}</p>
                    <p className="tabular text-sm text-muted-foreground">
                      AM {formatNumber(r.morningYield, 1)} · PM {formatNumber(r.eveningYield, 1)} ·{" "}
                      <span className="font-medium text-foreground">{formatNumber(r.totalYield, 1)} L</span>
                    </p>
                  </div>
                  <Badge variant={QUALITY_TONE[r.quality]}>{QUALITY_LABELS[r.quality]}</Badge>
                  <RecordActions label={`milk record ${formatDate(r.date)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Date</TableHead>
                    <TableHead className="text-right">Morning (L)</TableHead>
                    <TableHead className="text-right">Evening (L)</TableHead>
                    <TableHead className="text-right">Total (L)</TableHead>
                    <TableHead>Quality</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="w-12 pr-6">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="pl-6">{formatDate(r.date)}</TableCell>
                      <TableCell className="tabular text-right">{formatNumber(r.morningYield, 1)}</TableCell>
                      <TableCell className="tabular text-right">{formatNumber(r.eveningYield, 1)}</TableCell>
                      <TableCell className="tabular text-right font-medium">{formatNumber(r.totalYield, 1)}</TableCell>
                      <TableCell>
                        <Badge variant={QUALITY_TONE[r.quality]}>{QUALITY_LABELS[r.quality]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-muted-foreground">{r.notes || "—"}</TableCell>
                      <TableCell className="pr-6 text-right">
                        <RecordActions label={`milk record ${formatDate(r.date)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </SectionCard>

      <MilkRecordDialog open={dialogOpen} onOpenChange={setDialogOpen} animal={animal} record={editing} />
    </div>
  );
}

interface MilkRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  animal: Livestock;
  record?: MilkRecord;
}

export function MilkRecordDialog({ open, onOpenChange, animal, record }: MilkRecordDialogProps) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange}>
      <MilkForm animal={animal} record={record} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function MilkForm({ animal, record, onClose }: { animal: Livestock; record?: MilkRecord; onClose: () => void }) {
  const [records, setRecords] = useCollection("milkRecords");
  const [date, setDate] = useState(toDateKey(record ? new Date(record.date) : new Date()));
  const [morning, setMorning] = useState(record ? String(record.morningYield) : "");
  const [evening, setEvening] = useState(record ? String(record.eveningYield) : "");
  const [quality, setQuality] = useState<MilkRecord["quality"]>(record?.quality ?? "GOOD");
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [errors, setErrors] = useState<{ date?: string; morning?: string; evening?: string }>({});

  const am = Number(morning) || 0;
  const pm = Number(evening) || 0;

  const save = () => {
    const next: typeof errors = {};
    if (!date) next.date = "Enter the date.";
    else if (date > toDateKey()) next.date = "Date cannot be in the future.";
    else if (records.some((r) => r.livestockId === animal.id && r.id !== record?.id && toDateKey(new Date(r.date)) === date))
      next.date = "This day is already logged. Edit that record instead.";
    if (morning !== "" && (Number.isNaN(Number(morning)) || am < 0)) next.morning = "Enter litres (0 or more).";
    if (evening !== "" && (Number.isNaN(Number(evening)) || pm < 0)) next.evening = "Enter litres (0 or more).";
    if (!next.morning && !next.evening && am + pm <= 0) next.morning = "Enter at least one yield.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const saved: MilkRecord = {
      id: record?.id ?? newId("milk"),
      livestockId: animal.id,
      date: fromDateKey(date),
      morningYield: am,
      eveningYield: pm,
      totalYield: Math.round((am + pm) * 100) / 100,
      quality,
      notes: notes.trim() || undefined,
    };
    setRecords((prev) => (record ? prev.map((r) => (r.id === record.id ? saved : r)) : [saved, ...prev]));
    toast.success(record ? "Milk record updated" : `${formatNumber(saved.totalYield, 1)} L logged for ${displayName(animal)}`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{record ? "Edit milk record" : "Log milk"}</DialogTitle>
        <DialogDescription>Daily yield for {displayName(animal)}.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="milkDate" required error={errors.date} className="sm:col-span-2">
          <Input id="milkDate" type="date" max={toDateKey()} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
        </Field>
        <Field label="Morning (L)" htmlFor="milkMorning" error={errors.morning}>
          <Input
            id="milkMorning"
            type="number"
            inputMode="decimal"
            step="0.1"
            min={0}
            value={morning}
            onChange={(e) => setMorning(e.target.value)}
            placeholder="0.0"
            aria-invalid={Boolean(errors.morning)}
          />
        </Field>
        <Field label="Evening (L)" htmlFor="milkEvening" error={errors.evening}>
          <Input
            id="milkEvening"
            type="number"
            inputMode="decimal"
            step="0.1"
            min={0}
            value={evening}
            onChange={(e) => setEvening(e.target.value)}
            placeholder="0.0"
            aria-invalid={Boolean(errors.evening)}
          />
        </Field>
        <Field label="Quality" htmlFor="milkQuality" required className="sm:col-span-2">
          <OptionSelect id="milkQuality" value={quality} onChange={setQuality} options={QUALITY_LABELS} />
        </Field>
        <Field label="Notes" htmlFor="milkNotes" hint="Optional" className="sm:col-span-2">
          <Textarea id="milkNotes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations about yield or quality" />
        </Field>
        <div className="flex items-center justify-between rounded-lg bg-info-soft px-4 py-3 sm:col-span-2">
          <span className="text-sm font-medium text-foreground">Total yield</span>
          <span className="tabular text-xl font-semibold text-info">{formatNumber(am + pm, 1)} L</span>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save}>{record ? "Save changes" : "Save record"}</Button>
      </DialogFooter>
    </>
  );
}
