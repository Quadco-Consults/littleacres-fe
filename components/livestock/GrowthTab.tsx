"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Plus, Scale } from "lucide-react";
import { toast } from "sonner";
import { newId, useDB } from "@/lib/store";
import type { Livestock, WeightRecord } from "@/lib/data/types";
import { formatDate, formatNumber, formatShortDate, toDateKey } from "@/lib/format";
import { EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { TrendChart } from "@/components/charts/TrendChart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { changeWeights } from "./actions";
import { FormDialog, RecordActions, SectionCard } from "./parts";
import { byDateDesc, displayName, fromDateKey, optionalNumber } from "./utils";

function Change({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("tabular inline-flex items-center gap-0.5 font-medium", up ? "text-success" : "text-danger")}>
      <Icon className="size-3.5" aria-hidden />
      {up ? "+" : "−"}
      {formatNumber(Math.abs(value), 1)} kg
      <span className="sr-only">{up ? "gain" : "loss"}</span>
    </span>
  );
}

export function GrowthTab({ animal }: { animal: Livestock }) {
  const allRecords = useDB((db) => db.weightRecords);
  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WeightRecord | undefined>();

  const records = useMemo(
    () => allRecords.filter((r) => r.livestockId === animal.id).sort(byDateDesc((r) => r.date)),
    [allRecords, animal.id]
  );
  const chartData = records
    .slice()
    .reverse()
    .map((r) => ({ date: formatShortDate(r.date), weight: r.weight }));

  const openAdd = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };
  const openEdit = (record: WeightRecord) => {
    setEditing(record);
    setDialogOpen(true);
  };
  const remove = async (record: WeightRecord) => {
    const ok = await confirm({
      title: "Delete weight record?",
      description: `${formatNumber(record.weight, 1)} kg on ${formatDate(record.date)} will be removed. Current weight follows the latest remaining record.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    changeWeights(animal.id, (prev) => prev.filter((r) => r.id !== record.id));
    toast.success("Weight record deleted");
  };

  const addButton = (
    <Button size="sm" onClick={openAdd}>
      <Plus /> Add weight
    </Button>
  );

  return (
    <div className="space-y-4">
      {chartData.length > 1 && (
        <SectionCard title="Weight trend" description="All recorded weighings">
          <TrendChart
            data={chartData}
            xKey="date"
            series={[{ key: "weight", label: "Weight (kg)", color: "var(--chart-1)", type: "line" }]}
            valueFormatter={(v) => `${formatNumber(v)} kg`}
            summary={`Weight of ${displayName(animal)} across ${chartData.length} weighings`}
          />
        </SectionCard>
      )}

      <SectionCard title="Weight records" action={addButton} flush>
        {records.length === 0 ? (
          <EmptyState icon={Scale} title="No weighings yet" description="Record weights to follow growth and condition." action={addButton} />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {records.map((r, i) => {
                const prev = records[i + 1];
                return (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">
                        <span className="tabular">{formatNumber(r.weight, 1)} kg</span>
                        {r.bodyConditionScore !== undefined && (
                          <span className="ml-2 text-sm font-normal text-muted-foreground">BCS {r.bodyConditionScore}/5</span>
                        )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(r.date)}
                        {r.notes ? ` · ${r.notes}` : ""}
                      </p>
                    </div>
                    {prev && <Change value={r.weight - prev.weight} />}
                    <RecordActions label={`weight ${formatDate(r.date)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                  </li>
                );
              })}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Date</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead className="text-right">Body condition</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="w-12 pr-6">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r, i) => {
                    const prev = records[i + 1];
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="pl-6">{formatDate(r.date)}</TableCell>
                        <TableCell className="tabular text-right font-medium">{formatNumber(r.weight, 1)} kg</TableCell>
                        <TableCell className="tabular text-right">
                          {r.bodyConditionScore !== undefined ? `${r.bodyConditionScore}/5` : "—"}
                        </TableCell>
                        <TableCell className="text-right">{prev ? <Change value={r.weight - prev.weight} /> : "—"}</TableCell>
                        <TableCell className="max-w-[240px] truncate text-muted-foreground">{r.notes || "—"}</TableCell>
                        <TableCell className="pr-6 text-right">
                          <RecordActions label={`weight ${formatDate(r.date)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </SectionCard>

      <FormDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <WeightForm animal={animal} record={editing} onClose={() => setDialogOpen(false)} />
      </FormDialog>
    </div>
  );
}

function WeightForm({ animal, record, onClose }: { animal: Livestock; record?: WeightRecord; onClose: () => void }) {
  const [date, setDate] = useState(toDateKey(record ? new Date(record.date) : new Date()));
  const [weight, setWeight] = useState(record?.weight.toString() ?? "");
  const [bcs, setBcs] = useState(record?.bodyConditionScore?.toString() ?? "");
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [errors, setErrors] = useState<{ date?: string; weight?: string; bcs?: string }>({});

  const save = () => {
    const next: typeof errors = {};
    if (!date) next.date = "Enter the date.";
    else if (date > toDateKey()) next.date = "Date cannot be in the future.";
    const kg = Number(weight);
    if (weight.trim() === "" || Number.isNaN(kg) || kg <= 0) next.weight = "Enter a weight above 0.";
    const score = optionalNumber(bcs);
    if (score !== undefined && (Number.isNaN(score) || score < 1 || score > 5)) next.bcs = "Score must be between 1 and 5.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const saved: WeightRecord = {
      id: record?.id ?? newId("weight"),
      livestockId: animal.id,
      date: fromDateKey(date),
      weight: kg,
      bodyConditionScore: score,
      notes: notes.trim() || undefined,
    };
    changeWeights(animal.id, (prev) => (record ? prev.map((r) => (r.id === record.id ? saved : r)) : [saved, ...prev]));
    toast.success(record ? "Weight record updated" : `${formatNumber(kg, 1)} kg recorded for ${displayName(animal)}`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{record ? "Edit weight" : "Record weight"}</DialogTitle>
        <DialogDescription>The latest weighing becomes {displayName(animal)}&apos;s current weight.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="weightDate" required error={errors.date} className="sm:col-span-2">
          <Input id="weightDate" type="date" max={toDateKey()} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
        </Field>
        <Field label="Weight (kg)" htmlFor="weightKg" required error={errors.weight}>
          <Input
            id="weightKg"
            type="number"
            inputMode="decimal"
            step="0.1"
            min={0}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 520"
            aria-invalid={Boolean(errors.weight)}
          />
        </Field>
        <Field label="Body condition (1–5)" htmlFor="weightBcs" hint="Optional" error={errors.bcs}>
          <Input
            id="weightBcs"
            type="number"
            inputMode="decimal"
            step="0.5"
            min={1}
            max={5}
            value={bcs}
            onChange={(e) => setBcs(e.target.value)}
            placeholder="e.g. 3.5"
            aria-invalid={Boolean(errors.bcs)}
          />
        </Field>
        <Field label="Notes" htmlFor="weightNotes" hint="Optional" className="sm:col-span-2">
          <Textarea id="weightNotes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations" />
        </Field>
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
