"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/shared/Page";
import { formatNumber, toDateKey } from "@/lib/format";
import type { Batch, ProductionRecord } from "@/lib/data/types";

type Grade = ProductionRecord["qualityGrade"];

export const GRADE_LABEL: Record<Grade, string> = {
  A: "Grade A (premium)",
  B: "Grade B (standard)",
  C: "Grade C (low)",
};

export interface ProductionInput {
  date: string;
  batchId: string;
  eggsCollected: number;
  brokenEggs: number;
  qualityGrade: Grade;
  notes: string;
}

interface FormState {
  date: string;
  batchId: string;
  eggsCollected: string;
  brokenEggs: string;
  qualityGrade: Grade;
  notes: string;
}

type Errors = Partial<Record<"date" | "batchId" | "eggsCollected" | "brokenEggs", string>>;

function initialState(r: ProductionRecord | null): FormState {
  return r
    ? {
        date: toDateKey(r.date),
        batchId: r.batchId,
        eggsCollected: String(r.eggsCollected),
        brokenEggs: String(r.brokenEggs),
        qualityGrade: r.qualityGrade,
        notes: r.notes ?? "",
      }
    : { date: toDateKey(), batchId: "", eggsCollected: "", brokenEggs: "", qualityGrade: "A", notes: "" };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: ProductionRecord | null;
  batches: Batch[];
  onSave: (input: ProductionInput) => void;
}

export function ProductionFormDialog({ open, onOpenChange, record, batches, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && (
          <ProductionForm
            key={record?.id ?? "new"}
            record={record}
            batches={batches}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProductionForm({
  record,
  batches,
  onCancel,
  onSave,
}: {
  record: ProductionRecord | null;
  batches: Batch[];
  onCancel: () => void;
  onSave: (input: ProductionInput) => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(record));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const eggs = Number(form.eggsCollected);
    const broken = form.brokenEggs === "" ? 0 : Number(form.brokenEggs);
    const next: Errors = {};
    if (!form.date) next.date = "Pick a date.";
    else if (form.date > toDateKey()) next.date = "Date can't be in the future.";
    if (!form.batchId) next.batchId = "Choose a batch.";
    if (form.eggsCollected === "" || !Number.isInteger(eggs) || eggs < 0)
      next.eggsCollected = "Enter a whole number of eggs.";
    if (!Number.isInteger(broken) || broken < 0) next.brokenEggs = "Enter a whole number (0 or more).";
    else if (!next.eggsCollected && broken > eggs) next.brokenEggs = "Broken eggs can't exceed eggs graded.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({
      date: form.date,
      batchId: form.batchId,
      eggsCollected: eggs,
      brokenEggs: broken,
      qualityGrade: form.qualityGrade,
      notes: form.notes.trim(),
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{record ? "Edit grading record" : "Record grading"}</DialogTitle>
        <DialogDescription>Eggs graded for one batch on one day, with breakages and grade.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="prod-date" required error={errors.date}>
          <Input
            id="prod-date"
            type="date"
            max={toDateKey()}
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
            aria-invalid={!!errors.date}
          />
        </Field>

        <Field label="Batch" htmlFor="prod-batch" required error={errors.batchId}>
          <Select value={form.batchId} onValueChange={(v) => set("batchId", v ?? "")}>
            <SelectTrigger id="prod-batch" className="w-full" aria-invalid={!!errors.batchId}>
              <SelectValue placeholder="Select batch">
                {(value: string | null) => batches.find((b) => b.id === value)?.batchCode ?? "Select batch"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {batches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.batchCode} ({formatNumber(b.currentCount)} birds)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Eggs graded" htmlFor="prod-eggs" required error={errors.eggsCollected}>
          <Input
            id="prod-eggs"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            placeholder="e.g. 1650"
            value={form.eggsCollected}
            onChange={(e) => set("eggsCollected", e.target.value)}
            aria-invalid={!!errors.eggsCollected}
          />
        </Field>

        <Field label="Broken eggs" htmlFor="prod-broken" error={errors.brokenEggs}>
          <Input
            id="prod-broken"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            placeholder="0"
            value={form.brokenEggs}
            onChange={(e) => set("brokenEggs", e.target.value)}
            aria-invalid={!!errors.brokenEggs}
          />
        </Field>

        <Field label="Quality grade" htmlFor="prod-grade" required className="sm:col-span-2">
          <Select value={form.qualityGrade} onValueChange={(v) => v && set("qualityGrade", v as Grade)}>
            <SelectTrigger id="prod-grade" className="w-full">
              <SelectValue>{(v: Grade | null) => (v ? GRADE_LABEL[v] : "Select grade")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(GRADE_LABEL) as Grade[]).map((g) => (
                <SelectItem key={g} value={g}>
                  {GRADE_LABEL[g]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Notes" htmlFor="prod-notes" className="sm:col-span-2">
          <Textarea
            id="prod-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Shell quality, size mix, anything unusual"
          />
        </Field>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={submit}>{record ? "Save changes" : "Save record"}</Button>
      </DialogFooter>
    </>
  );
}
