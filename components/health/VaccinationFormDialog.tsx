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
import type { Batch, Vaccination } from "@/lib/data/types";

export const COMMON_VACCINES = [
  "Newcastle Disease (NCD)",
  "Infectious Bursal Disease (Gumboro)",
  "Fowl Pox",
  "Infectious Bronchitis (IB)",
  "Marek's Disease",
  "Avian Influenza",
  "Fowl Cholera",
  "Coccidiosis",
];
const OTHER = "__other__";

export interface VaccinationInput {
  batchId: string;
  vaccineName: string;
  scheduledDate: string;
  dose: string;
  cost: number;
  notes: string;
}

interface FormState {
  batchId: string;
  vaccineChoice: string;
  customVaccine: string;
  scheduledDate: string;
  dose: string;
  cost: string;
  notes: string;
}

type Errors = Partial<Record<"batchId" | "vaccine" | "scheduledDate" | "cost", string>>;

function initialState(v: Vaccination | null): FormState {
  if (!v) {
    return {
      batchId: "",
      vaccineChoice: "",
      customVaccine: "",
      scheduledDate: toDateKey(),
      dose: "",
      cost: "",
      notes: "",
    };
  }
  const known = COMMON_VACCINES.includes(v.vaccineName);
  return {
    batchId: v.batchId,
    vaccineChoice: known ? v.vaccineName : OTHER,
    customVaccine: known ? "" : v.vaccineName,
    scheduledDate: v.scheduledDate,
    dose: v.dose,
    cost: v.cost ? String(v.cost) : "",
    notes: v.notes,
  };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Record being edited, or null to schedule a new one. */
  vaccination: Vaccination | null;
  /** Batches that can be picked (active batches, plus the edited record's batch). */
  batches: Batch[];
  onSave: (input: VaccinationInput) => void;
}

export function VaccinationFormDialog({ open, onOpenChange, vaccination, batches, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {/* Keyed so the form resets every time the dialog opens for a different record. */}
        {open && (
          <VaccinationForm
            key={vaccination?.id ?? "new"}
            vaccination={vaccination}
            batches={batches}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function VaccinationForm({
  vaccination,
  batches,
  onCancel,
  onSave,
}: {
  vaccination: Vaccination | null;
  batches: Batch[];
  onCancel: () => void;
  onSave: (input: VaccinationInput) => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(vaccination));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const vaccineName = form.vaccineChoice === OTHER ? form.customVaccine.trim() : form.vaccineChoice;
    const cost = form.cost === "" ? 0 : Number(form.cost);
    const next: Errors = {};
    if (!form.batchId) next.batchId = "Choose a batch.";
    if (!vaccineName) next.vaccine = form.vaccineChoice === OTHER ? "Enter the vaccine name." : "Choose a vaccine.";
    if (!form.scheduledDate) next.scheduledDate = "Pick a date.";
    if (!Number.isFinite(cost) || cost < 0) next.cost = "Enter a cost of ₦0 or more.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({
      batchId: form.batchId,
      vaccineName,
      scheduledDate: form.scheduledDate,
      dose: form.dose.trim(),
      cost,
      notes: form.notes.trim(),
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{vaccination ? "Edit vaccination" : "Schedule vaccination"}</DialogTitle>
        <DialogDescription>
          {vaccination ? "Update the schedule details." : "Add a vaccination to a batch's schedule."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Batch" htmlFor="vac-batch" required error={errors.batchId}>
          <Select value={form.batchId} onValueChange={(v) => set("batchId", v ?? "")}>
            <SelectTrigger id="vac-batch" className="w-full" aria-invalid={!!errors.batchId}>
              <SelectValue placeholder="Select batch">
                {(value: string | null) => {
                  const b = batches.find((x) => x.id === value);
                  return b ? b.batchCode : "Select batch";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {batches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.batchCode} · {b.type === "LAYER" ? "Layer" : "Broiler"} ({formatNumber(b.currentCount)} birds)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Vaccine" htmlFor="vac-name" required error={form.vaccineChoice === OTHER ? undefined : errors.vaccine}>
          <Select value={form.vaccineChoice} onValueChange={(v) => set("vaccineChoice", v ?? "")}>
            <SelectTrigger id="vac-name" className="w-full" aria-invalid={!!errors.vaccine && form.vaccineChoice !== OTHER}>
              <SelectValue placeholder="Select vaccine">
                {(value: string | null) => (value === OTHER ? "Other" : value || "Select vaccine")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {COMMON_VACCINES.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
              <SelectItem value={OTHER}>Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        {form.vaccineChoice === OTHER && (
          <Field label="Vaccine name" htmlFor="vac-custom" required error={errors.vaccine} className="sm:col-span-2">
            <Input
              id="vac-custom"
              value={form.customVaccine}
              onChange={(e) => set("customVaccine", e.target.value)}
              placeholder="e.g. Egg Drop Syndrome (EDS)"
              aria-invalid={!!errors.vaccine}
            />
          </Field>
        )}

        <Field label="Scheduled date" htmlFor="vac-date" required error={errors.scheduledDate}>
          <Input
            id="vac-date"
            type="date"
            value={form.scheduledDate}
            onChange={(e) => set("scheduledDate", e.target.value)}
            aria-invalid={!!errors.scheduledDate}
          />
        </Field>

        <Field label="Cost (₦)" htmlFor="vac-cost" error={errors.cost}>
          <Input
            id="vac-cost"
            type="number"
            inputMode="decimal"
            min={0}
            step={100}
            placeholder="0"
            value={form.cost}
            onChange={(e) => set("cost", e.target.value)}
            aria-invalid={!!errors.cost}
          />
        </Field>

        <Field label="Dose / method" htmlFor="vac-dose" className="sm:col-span-2">
          <Input
            id="vac-dose"
            value={form.dose}
            onChange={(e) => set("dose", e.target.value)}
            placeholder="e.g. 1 drop per bird, 0.2 ml subcutaneous"
          />
        </Field>

        <Field label="Notes" htmlFor="vac-notes" className="sm:col-span-2">
          <Textarea
            id="vac-notes"
            rows={3}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Instructions or observations"
          />
        </Field>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={submit}>{vaccination ? "Save changes" : "Schedule"}</Button>
      </DialogFooter>
    </>
  );
}
