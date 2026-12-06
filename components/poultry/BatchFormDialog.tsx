"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/shared/Page";
import { newId, updateDB } from "@/lib/store";
import { formatCurrency, toDateKey } from "@/lib/format";
import type { Batch, BatchType } from "@/lib/data/types";

interface FormState {
  type: BatchType;
  breed: string;
  arrivalDate: string;
  initialCount: string;
  currentCount: string;
  supplier: string;
  costPerBird: string;
  status: string;
  notes: string;
}

const toForm = (b?: Batch): FormState => ({
  type: (b?.type as BatchType) ?? "LAYER",
  breed: b?.breed ?? "",
  arrivalDate: b ? toDateKey(b.arrivalDate) : toDateKey(),
  initialCount: b ? String(b.initialCount) : "",
  currentCount: b ? String(b.currentCount) : "",
  supplier: b?.supplier ?? "",
  costPerBird: b ? String(b.costPerBird) : "",
  status: b?.status ?? "ACTIVE",
  notes: b?.notes ?? "",
});

/** Next code for a type and year, e.g. L-2026-004 (never reuses a deleted number). */
function nextBatchCode(batches: Batch[], type: BatchType, arrival: string) {
  const prefix = `${type === "LAYER" ? "L" : "B"}-${arrival.slice(0, 4)}-`;
  const seq = batches
    .map((b) => b.batchCode)
    .filter((c) => c.slice(2, 7) === prefix.slice(2))
    .map((c) => Number(c.split("-")[2]) || 0);
  return prefix + String(Math.max(0, ...seq) + 1).padStart(3, "0");
}

export function BatchFormDialog({
  open,
  onOpenChange,
  batch,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit mode */
  batch?: Batch;
}) {
  const [form, setForm] = useState<FormState>(() => toForm(batch));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const editing = !!batch;

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.breed.trim()) e.breed = "Enter the breed, e.g. ISA Brown";
    if (!form.arrivalDate) e.arrivalDate = "Choose the arrival date";
    else if (form.arrivalDate > toDateKey()) e.arrivalDate = "Arrival can’t be in the future";
    const initial = Number(form.initialCount);
    if (!Number.isInteger(initial) || initial <= 0) e.initialCount = "Enter the number of birds received";
    if (editing) {
      const current = Number(form.currentCount);
      if (!Number.isInteger(current) || current < 0) e.currentCount = "Enter a whole number";
      else if (current > initial) e.currentCount = "Can’t be more than the initial count";
    }
    const cost = Number(form.costPerBird);
    if (!(cost >= 0) || form.costPerBird === "") e.costPerBird = "Enter the cost per bird (0 if donated)";
    if (!form.supplier.trim()) e.supplier = "Enter the supplier or hatchery";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const now = new Date();
    let code = batch?.batchCode ?? "";
    updateDB((db) => {
      if (batch) {
        return {
          ...db,
          batches: db.batches.map((b) =>
            b.id === batch.id
              ? {
                  ...b,
                  type: form.type,
                  breed: form.breed.trim(),
                  arrivalDate: new Date(`${form.arrivalDate}T00:00:00`),
                  initialCount: Number(form.initialCount),
                  currentCount: Number(form.currentCount),
                  supplier: form.supplier.trim(),
                  costPerBird: Number(form.costPerBird),
                  status: form.status,
                  notes: form.notes.trim(),
                  updatedAt: now,
                }
              : b
          ),
        };
      }
      code = nextBatchCode(db.batches, form.type, form.arrivalDate);
      const created: Batch = {
        id: newId("batch"),
        batchCode: code,
        type: form.type,
        breed: form.breed.trim(),
        arrivalDate: new Date(`${form.arrivalDate}T00:00:00`),
        initialCount: Number(form.initialCount),
        currentCount: Number(form.initialCount),
        status: "ACTIVE",
        supplier: form.supplier.trim(),
        costPerBird: Number(form.costPerBird),
        notes: form.notes.trim(),
        supplierId: "",
        createdAt: now,
        updatedAt: now,
        image: null,
      };
      return { ...db, batches: [created, ...db.batches] };
    });
    toast.success(editing ? `${code} updated` : `Batch ${code} created`, {
      description: editing ? undefined : `${Number(form.initialCount).toLocaleString("en-NG")} birds · it now appears in the Daily Log.`,
    });
    onOpenChange(false);
  };

  const total = Number(form.initialCount) * Number(form.costPerBird);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${batch.batchCode}` : "New batch"}</DialogTitle>
          <DialogDescription>
            {editing ? "Correct the batch details." : "Register a flock that has just arrived. The batch code is assigned automatically."}
          </DialogDescription>
        </DialogHeader>

        <form
          id="batch-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label="Type" required>
            <Select value={form.type} onValueChange={(v) => v && set("type", v as BatchType)}>
              <SelectTrigger aria-label="Type">
                <SelectValue>{form.type === "LAYER" ? "Layer (eggs)" : "Broiler (meat)"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LAYER">Layer (eggs)</SelectItem>
                <SelectItem value="BROILER">Broiler (meat)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Breed" htmlFor="breed" required error={errors.breed}>
            <Input id="breed" value={form.breed} onChange={(e) => set("breed", e.target.value)} placeholder="ISA Brown" aria-invalid={!!errors.breed} />
          </Field>
          <Field label="Arrival date" htmlFor="arrival" required error={errors.arrivalDate}>
            <Input id="arrival" type="date" max={toDateKey()} value={form.arrivalDate} onChange={(e) => set("arrivalDate", e.target.value)} aria-invalid={!!errors.arrivalDate} />
          </Field>
          <Field label="Birds received" htmlFor="initial" required error={errors.initialCount}>
            <Input
              id="initial"
              type="number"
              inputMode="numeric"
              min={1}
              value={form.initialCount}
              onChange={(e) => set("initialCount", e.target.value)}
              aria-invalid={!!errors.initialCount}
            />
          </Field>
          {editing && (
            <Field
              label="Birds alive now"
              htmlFor="current"
              required
              error={errors.currentCount}
              hint="Record deaths in the Daily Log. Only change this to correct an error."
            >
              <Input
                id="current"
                type="number"
                inputMode="numeric"
                min={0}
                value={form.currentCount}
                onChange={(e) => set("currentCount", e.target.value)}
                aria-invalid={!!errors.currentCount}
              />
            </Field>
          )}
          {editing && (
            <Field label="Status">
              <Select value={form.status} onValueChange={(v) => v && set("status", v)}>
                <SelectTrigger aria-label="Status">
                  <SelectValue>{{ ACTIVE: "Active", SOLD: "Sold", CLOSED: "Closed" }[form.status] ?? form.status}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="SOLD">Sold</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}
          <Field label="Supplier / hatchery" htmlFor="supplier" required error={errors.supplier}>
            <Input id="supplier" value={form.supplier} onChange={(e) => set("supplier", e.target.value)} placeholder="Zartech Limited" aria-invalid={!!errors.supplier} />
          </Field>
          <Field
            label="Cost per bird (₦)"
            htmlFor="cost"
            required
            error={errors.costPerBird}
            hint={total > 0 ? `Total ${formatCurrency(total)}` : undefined}
          >
            <Input
              id="cost"
              type="number"
              inputMode="decimal"
              min={0}
              value={form.costPerBird}
              onChange={(e) => set("costPerBird", e.target.value)}
              aria-invalid={!!errors.costPerBird}
            />
          </Field>
          <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
            <Textarea id="notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Condition on arrival, vaccinations at hatchery…" />
          </Field>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="batch-form">
            {editing ? "Save changes" : "Create batch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
