"use client";

import { useMemo, useState } from "react";
import { HeartPulse, Plus } from "lucide-react";
import { toast } from "sonner";
import { newId, useCollection } from "@/lib/store";
import type { HealthRecord, Livestock } from "@/lib/data/types";
import { formatCurrency, formatDate, toDateKey } from "@/lib/format";
import { EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OptionSelect } from "./OptionSelect";
import { FormDialog, RecordActions, SectionCard } from "./parts";
import { HEALTH_TYPE_LABELS, HEALTH_TYPE_TONE, byDateDesc, displayName, fromDateKey, optionalNumber } from "./utils";

function DueBadge({ date }: { date: Date }) {
  const key = toDateKey(new Date(date));
  const today = toDateKey();
  if (key < today) return <Badge variant="danger">Overdue {formatDate(date)}</Badge>;
  return <Badge variant="neutral">Due {formatDate(date)}</Badge>;
}

export function HealthTab({ animal }: { animal: Livestock }) {
  const [allRecords, setRecords] = useCollection("healthRecords");
  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<HealthRecord | undefined>();

  const records = useMemo(
    () => allRecords.filter((r) => r.livestockId === animal.id).sort(byDateDesc((r) => r.date)),
    [allRecords, animal.id]
  );
  const totalCost = records.reduce((sum, r) => sum + (r.cost ?? 0), 0);

  const openAdd = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };
  const openEdit = (record: HealthRecord) => {
    setEditing(record);
    setDialogOpen(true);
  };
  const remove = async (record: HealthRecord) => {
    const ok = await confirm({
      title: "Delete health record?",
      description: `"${record.description}" on ${formatDate(record.date)} will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setRecords((prev) => prev.filter((r) => r.id !== record.id));
    toast.success("Health record deleted");
  };

  const addButton = (
    <Button size="sm" onClick={openAdd}>
      <Plus /> Add record
    </Button>
  );

  return (
    <div className="space-y-4">
      <SectionCard
        title="Health history"
        description={records.length > 0 ? `${records.length} records · ${formatCurrency(totalCost)} spent` : undefined}
        action={addButton}
        flush
      >
        {records.length === 0 ? (
          <EmptyState
            icon={HeartPulse}
            title="No health records"
            description="Log vaccinations, deworming, treatments and vet visits."
            action={addButton}
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {records.map((r) => (
                <li key={r.id} className="flex gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={HEALTH_TYPE_TONE[r.type]}>{HEALTH_TYPE_LABELS[r.type]}</Badge>
                      <span className="text-sm text-muted-foreground">{formatDate(r.date)}</span>
                    </div>
                    <p className="font-medium text-foreground">{r.description}</p>
                    {(r.medication || r.veterinarian || r.cost) && (
                      <p className="text-sm text-muted-foreground">
                        {[r.medication && `${r.medication}${r.dosage ? ` (${r.dosage})` : ""}`, r.veterinarian, r.cost ? formatCurrency(r.cost) : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {r.nextDueDate && <DueBadge date={r.nextDueDate} />}
                  </div>
                  <RecordActions label={`health record ${r.description}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Medication</TableHead>
                    <TableHead className="hidden lg:table-cell">Vet</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead>Next due</TableHead>
                    <TableHead className="w-12 pr-6">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="pl-6">{formatDate(r.date)}</TableCell>
                      <TableCell>
                        <Badge variant={HEALTH_TYPE_TONE[r.type]}>{HEALTH_TYPE_LABELS[r.type]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[220px] whitespace-normal">{r.description}</TableCell>
                      <TableCell>
                        {r.medication || "—"}
                        {r.dosage && <div className="text-xs text-muted-foreground">{r.dosage}</div>}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{r.veterinarian || "—"}</TableCell>
                      <TableCell className="tabular text-right">{r.cost ? formatCurrency(r.cost) : "—"}</TableCell>
                      <TableCell>{r.nextDueDate ? <DueBadge date={r.nextDueDate} /> : "—"}</TableCell>
                      <TableCell className="pr-6 text-right">
                        <RecordActions label={`health record ${r.description}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </SectionCard>

      <FormDialog open={dialogOpen} onOpenChange={setDialogOpen} className="max-w-2xl">
        <HealthForm animal={animal} record={editing} onClose={() => setDialogOpen(false)} />
      </FormDialog>
    </div>
  );
}

type HealthErrors = Partial<Record<"date" | "description" | "cost" | "nextDueDate", string>>;

function HealthForm({ animal, record, onClose }: { animal: Livestock; record?: HealthRecord; onClose: () => void }) {
  const [, setRecords] = useCollection("healthRecords");
  const [form, setForm] = useState({
    date: toDateKey(record ? new Date(record.date) : new Date()),
    type: record?.type ?? ("VACCINATION" as HealthRecord["type"]),
    description: record?.description ?? "",
    medication: record?.medication ?? "",
    dosage: record?.dosage ?? "",
    veterinarian: record?.veterinarian ?? "",
    cost: record?.cost?.toString() ?? "",
    nextDueDate: record?.nextDueDate ? toDateKey(new Date(record.nextDueDate)) : "",
    notes: record?.notes ?? "",
  });
  const [errors, setErrors] = useState<HealthErrors>({});
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = () => {
    const next: HealthErrors = {};
    if (!form.date) next.date = "Enter the date.";
    if (!form.description.trim()) next.description = "Describe what was done.";
    const cost = optionalNumber(form.cost);
    if (cost !== undefined && (Number.isNaN(cost) || cost < 0)) next.cost = "Enter a valid amount.";
    if (form.nextDueDate && form.date && form.nextDueDate <= form.date) next.nextDueDate = "Must be after the record date.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const saved: HealthRecord = {
      id: record?.id ?? newId("health"),
      livestockId: animal.id,
      date: fromDateKey(form.date),
      type: form.type,
      description: form.description.trim(),
      medication: form.medication.trim() || undefined,
      dosage: form.dosage.trim() || undefined,
      veterinarian: form.veterinarian.trim() || undefined,
      cost,
      nextDueDate: form.nextDueDate ? fromDateKey(form.nextDueDate) : undefined,
      notes: form.notes.trim() || undefined,
    };
    setRecords((prev) => (record ? prev.map((r) => (r.id === record.id ? saved : r)) : [saved, ...prev]));
    toast.success(record ? "Health record updated" : `Health record added for ${displayName(animal)}`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{record ? "Edit health record" : "Add health record"}</DialogTitle>
        <DialogDescription>Health event for {displayName(animal)}.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="healthDate" required error={errors.date}>
          <Input id="healthDate" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} aria-invalid={Boolean(errors.date)} />
        </Field>
        <Field label="Type" htmlFor="healthType" required>
          <OptionSelect id="healthType" value={form.type} onChange={(v) => set("type", v)} options={HEALTH_TYPE_LABELS} />
        </Field>
        <Field label="Description" htmlFor="healthDescription" required error={errors.description} className="sm:col-span-2">
          <Input
            id="healthDescription"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="e.g. FMD vaccination"
            aria-invalid={Boolean(errors.description)}
          />
        </Field>
        <Field label="Medication" htmlFor="healthMedication" hint="Optional">
          <Input id="healthMedication" value={form.medication} onChange={(e) => set("medication", e.target.value)} placeholder="e.g. Ivermectin" />
        </Field>
        <Field label="Dosage" htmlFor="healthDosage" hint="Optional">
          <Input id="healthDosage" value={form.dosage} onChange={(e) => set("dosage", e.target.value)} placeholder="e.g. 10 ml oral" />
        </Field>
        <Field label="Veterinarian" htmlFor="healthVet" hint="Optional">
          <Input id="healthVet" value={form.veterinarian} onChange={(e) => set("veterinarian", e.target.value)} placeholder="e.g. Dr. Adeyemi" />
        </Field>
        <Field label="Cost (₦)" htmlFor="healthCost" hint="Optional" error={errors.cost}>
          <Input
            id="healthCost"
            type="number"
            inputMode="decimal"
            min={0}
            value={form.cost}
            onChange={(e) => set("cost", e.target.value)}
            placeholder="e.g. 3500"
            aria-invalid={Boolean(errors.cost)}
          />
        </Field>
        <Field label="Next due" htmlFor="healthNextDue" hint="Optional: booster or follow-up" error={errors.nextDueDate} className="sm:col-span-2">
          <Input
            id="healthNextDue"
            type="date"
            value={form.nextDueDate}
            onChange={(e) => set("nextDueDate", e.target.value)}
            aria-invalid={Boolean(errors.nextDueDate)}
          />
        </Field>
        <Field label="Notes" htmlFor="healthNotes" hint="Optional" className="sm:col-span-2">
          <Textarea id="healthNotes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Observations" />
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
