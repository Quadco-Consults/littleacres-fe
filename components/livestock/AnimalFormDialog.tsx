"use client";

import { useState } from "react";
import { toast } from "sonner";
import { newId, useCollection } from "@/lib/store";
import type { Livestock } from "@/lib/data/types";
import { toDateKey } from "@/lib/format";
import { Field } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageUpload } from "@/components/ui/image-upload";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OptionSelect } from "./OptionSelect";
import { FormDialog } from "./parts";
import {
  ACQUISITION_LABELS,
  FEMALE_GENDERS,
  GENDER_LABELS,
  GENDERS_BY_TYPE,
  MALE_GENDERS,
  STATUS_LABELS,
  TYPE_LABELS,
  displayName,
  fromDateKey,
  optionalNumber,
  type AcquisitionMethod,
  type AnimalStatus,
  type Gender,
  type LivestockType,
} from "./utils";

const NONE = "none";
const TAG_PREFIX: Record<LivestockType, string> = { CATTLE: "CAT", GOAT: "GOA", SHEEP: "SHE" };

interface AnimalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this animal; omit to register a new one. */
  animal?: Livestock;
}

export function AnimalFormDialog({ open, onOpenChange, animal }: AnimalFormDialogProps) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} className="max-w-2xl">
      <AnimalForm
        animal={animal}
        onDone={() => onOpenChange(false)}
        onCancel={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

type Errors = Partial<Record<"tagNumber" | "breed" | "dateOfBirth" | "acquisitionDate" | "acquisitionCost" | "currentWeight" | "location", string>>;

function suggestTag(livestock: Livestock[], type: LivestockType): string {
  const count = livestock.filter((a) => a.type === type).length + 1;
  return `${TAG_PREFIX[type]}-${new Date().getFullYear()}-${String(count).padStart(3, "0")}`;
}

function AnimalForm({
  animal,
  onDone,
  onCancel,
}: {
  animal?: Livestock;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [livestock, setLivestock] = useCollection("livestock");
  const editing = Boolean(animal);

  const [form, setForm] = useState(() => ({
    tagNumber: animal?.tagNumber ?? suggestTag(livestock, "CATTLE"),
    name: animal?.name ?? "",
    type: animal?.type ?? ("CATTLE" as LivestockType),
    breed: animal?.breed ?? "",
    gender: animal?.gender ?? ("COW" as Gender),
    dateOfBirth: animal ? toDateKey(new Date(animal.dateOfBirth)) : "",
    acquisitionMethod: animal?.acquisitionMethod ?? ("PURCHASED" as AcquisitionMethod),
    acquisitionDate: toDateKey(animal ? new Date(animal.acquisitionDate) : new Date()),
    acquisitionCost: animal?.acquisitionCost?.toString() ?? "",
    currentWeight: animal?.currentWeight?.toString() ?? "",
    location: animal?.location ?? "",
    status: animal?.status ?? ("ACTIVE" as AnimalStatus),
    motherId: animal?.motherId ?? NONE,
    fatherId: animal?.fatherId ?? NONE,
    image: animal?.image ?? "",
  }));
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const changeType = (type: LivestockType) =>
    setForm((f) => ({
      ...f,
      type,
      gender: GENDERS_BY_TYPE[type].includes(f.gender) ? f.gender : GENDERS_BY_TYPE[type][0],
      // Keep a hand-typed tag; refresh the suggestion otherwise.
      tagNumber: !editing && f.tagNumber === suggestTag(livestock, f.type) ? suggestTag(livestock, type) : f.tagNumber,
      motherId: NONE,
      fatherId: NONE,
    }));

  const genderOptions = Object.fromEntries(
    GENDERS_BY_TYPE[form.type].map((g) => [g, GENDER_LABELS[g]])
  ) as Record<Gender, string>;

  const parentOptions = (genders: Gender[]) =>
    Object.fromEntries([
      [NONE, "Unknown / not on farm"],
      ...livestock
        .filter((a) => a.id !== animal?.id && a.type === form.type && genders.includes(a.gender))
        .map((a) => [a.id, `${a.tagNumber} · ${a.name || "Unnamed"}`]),
    ]) as Record<string, string>;

  const save = () => {
    const next: Errors = {};
    const tag = form.tagNumber.trim();
    if (!tag) next.tagNumber = "Enter a tag number.";
    else if (livestock.some((a) => a.id !== animal?.id && a.tagNumber.toLowerCase() === tag.toLowerCase()))
      next.tagNumber = "Another animal already uses this tag.";
    if (!form.breed.trim()) next.breed = "Enter the breed.";
    if (!form.dateOfBirth) next.dateOfBirth = "Enter the date of birth.";
    else if (form.dateOfBirth > toDateKey()) next.dateOfBirth = "Date of birth cannot be in the future.";
    if (!form.acquisitionDate) next.acquisitionDate = "Enter the acquisition date.";
    else if (form.dateOfBirth && form.acquisitionDate < form.dateOfBirth)
      next.acquisitionDate = "Acquisition cannot be before birth.";
    const cost = optionalNumber(form.acquisitionCost);
    if (cost !== undefined && (Number.isNaN(cost) || cost < 0)) next.acquisitionCost = "Enter a valid amount.";
    const weight = optionalNumber(form.currentWeight);
    if (weight !== undefined && (Number.isNaN(weight) || weight <= 0)) next.currentWeight = "Enter a weight above 0.";
    if (!form.location.trim()) next.location = "Enter where the animal is kept.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const bornOnFarm = form.acquisitionMethod === "BORN_ON_FARM";
    const record: Livestock = {
      id: animal?.id ?? newId("liv"),
      tagNumber: tag,
      name: form.name.trim() || undefined,
      type: form.type,
      breed: form.breed.trim(),
      gender: form.gender,
      dateOfBirth: fromDateKey(form.dateOfBirth),
      acquisitionMethod: form.acquisitionMethod,
      acquisitionDate: fromDateKey(form.acquisitionDate),
      acquisitionCost: cost,
      currentWeight: weight,
      status: form.status,
      location: form.location.trim(),
      motherId: bornOnFarm && form.motherId !== NONE ? form.motherId : undefined,
      fatherId: bornOnFarm && form.fatherId !== NONE ? form.fatherId : undefined,
      image: form.image || undefined,
    };

    if (animal) {
      setLivestock((prev) => prev.map((a) => (a.id === animal.id ? record : a)));
      toast.success(`${displayName(record)} updated`);
      onDone();
    } else {
      setLivestock((prev) => [...prev, record]);
      toast.success(`${displayName(record)} added to the registry`);
      onDone();
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing ? `Edit ${displayName(animal!)}` : "Add animal"}</DialogTitle>
        <DialogDescription>
          {editing ? "Update identification, status and location." : "Register an animal in the livestock registry."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6">
        <section className="flex justify-center">
          <ImageUpload
            value={form.image || undefined}
            onChange={(value) => set("image", value ?? "")}
            variant="square"
            label="Photo"
            description="Optional. Helps identify the animal (max 1MB)."
            maxSizeMB={1}
          />
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Identification</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tag number" htmlFor="tagNumber" required error={errors.tagNumber}>
              <Input
                id="tagNumber"
                value={form.tagNumber}
                onChange={(e) => set("tagNumber", e.target.value)}
                placeholder="e.g. COW-2026-001"
                aria-invalid={Boolean(errors.tagNumber)}
              />
            </Field>
            <Field label="Name" htmlFor="name" hint="Optional">
              <Input id="name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Bella" />
            </Field>
            <Field label="Type" htmlFor="type" required>
              <OptionSelect id="type" value={form.type} onChange={changeType} options={TYPE_LABELS} />
            </Field>
            <Field label="Breed" htmlFor="breed" required error={errors.breed}>
              <Input
                id="breed"
                value={form.breed}
                onChange={(e) => set("breed", e.target.value)}
                placeholder="e.g. White Fulani"
                aria-invalid={Boolean(errors.breed)}
              />
            </Field>
            <Field label="Sex / class" htmlFor="gender" required>
              <OptionSelect id="gender" value={form.gender} onChange={(v) => set("gender", v)} options={genderOptions} />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth" required error={errors.dateOfBirth}>
              <Input
                id="dateOfBirth"
                type="date"
                max={toDateKey()}
                value={form.dateOfBirth}
                onChange={(e) => set("dateOfBirth", e.target.value)}
                aria-invalid={Boolean(errors.dateOfBirth)}
              />
            </Field>
            {editing && (
              <Field label="Status" htmlFor="status" required>
                <OptionSelect id="status" value={form.status} onChange={(v) => set("status", v)} options={STATUS_LABELS} />
              </Field>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Acquisition</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Method" htmlFor="acquisitionMethod" required>
              <OptionSelect
                id="acquisitionMethod"
                value={form.acquisitionMethod}
                onChange={(v) => set("acquisitionMethod", v)}
                options={ACQUISITION_LABELS}
              />
            </Field>
            <Field label="Date" htmlFor="acquisitionDate" required error={errors.acquisitionDate}>
              <Input
                id="acquisitionDate"
                type="date"
                value={form.acquisitionDate}
                onChange={(e) => set("acquisitionDate", e.target.value)}
                aria-invalid={Boolean(errors.acquisitionDate)}
              />
            </Field>
            <Field label="Cost (₦)" htmlFor="acquisitionCost" hint="Optional" error={errors.acquisitionCost}>
              <Input
                id="acquisitionCost"
                type="number"
                inputMode="decimal"
                min={0}
                value={form.acquisitionCost}
                onChange={(e) => set("acquisitionCost", e.target.value)}
                placeholder="e.g. 450000"
                aria-invalid={Boolean(errors.acquisitionCost)}
              />
            </Field>
            <Field
              label="Current weight (kg)"
              htmlFor="currentWeight"
              hint={editing ? "Updated automatically by weight records" : "Optional"}
              error={errors.currentWeight}
            >
              <Input
                id="currentWeight"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.1"
                value={form.currentWeight}
                onChange={(e) => set("currentWeight", e.target.value)}
                placeholder="e.g. 520"
                aria-invalid={Boolean(errors.currentWeight)}
              />
            </Field>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Location and parentage</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location" htmlFor="location" required error={errors.location} className="sm:col-span-2">
              <Input
                id="location"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="e.g. Pen A - Dairy Section"
                aria-invalid={Boolean(errors.location)}
              />
            </Field>
            {form.acquisitionMethod === "BORN_ON_FARM" && (
              <>
                <Field label="Mother" htmlFor="motherId">
                  <OptionSelect
                    id="motherId"
                    value={form.motherId}
                    onChange={(v) => set("motherId", v)}
                    options={parentOptions(FEMALE_GENDERS)}
                  />
                </Field>
                <Field label="Father" htmlFor="fatherId">
                  <OptionSelect
                    id="fatherId"
                    value={form.fatherId}
                    onChange={(v) => set("fatherId", v)}
                    options={parentOptions(MALE_GENDERS)}
                  />
                </Field>
              </>
            )}
          </div>
        </section>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save}>{editing ? "Save changes" : "Add animal"}</Button>
      </DialogFooter>
    </>
  );
}
