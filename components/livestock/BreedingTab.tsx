"use client";

import { useMemo, useState } from "react";
import { Baby, CalendarHeart, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { newId, useCollection, useDB } from "@/lib/store";
import type { CalvingRecord, Livestock } from "@/lib/data/types";
import { formatDate, formatNumber, toDateKey } from "@/lib/format";
import { EmptyState, Field, KpiCard, KpiGrid } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OptionSelect } from "./OptionSelect";
import { FormDialog, RecordActions, SectionCard } from "./parts";
import {
  CALF_GENDER_LABELS,
  CALVING_HEALTH_LABELS,
  CALVING_HEALTH_TONE,
  DIFFICULTY_LABELS,
  DIFFICULTY_TONE,
  byDateDesc,
  displayName,
  fromDateKey,
  offspringOf,
  optionalNumber,
} from "./utils";

export function BreedingTab({ animal }: { animal: Livestock }) {
  const [allRecords, setRecords] = useCollection("calvingRecords");
  const livestock = useDB((db) => db.livestock);
  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CalvingRecord | undefined>();

  const records = useMemo(
    () => allRecords.filter((r) => r.motherId === animal.id).sort(byDateDesc((r) => r.calvingDate)),
    [allRecords, animal.id]
  );
  const offspring = useMemo(() => offspringOf(livestock, animal.id), [livestock, animal.id]);
  const last = records[0];

  const openAdd = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };
  const openEdit = (record: CalvingRecord) => {
    setEditing(record);
    setDialogOpen(true);
  };
  const remove = async (record: CalvingRecord) => {
    const ok = await confirm({
      title: "Delete calving record?",
      description: `The calving on ${formatDate(record.calvingDate)} will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setRecords((prev) => prev.filter((r) => r.id !== record.id));
    toast.success("Calving record deleted");
  };

  const addButton = (
    <Button size="sm" onClick={openAdd}>
      <Plus /> Record calving
    </Button>
  );

  const badges = (r: CalvingRecord) => (
    <>
      <Badge variant={DIFFICULTY_TONE[r.calvingDifficulty]}>{DIFFICULTY_LABELS[r.calvingDifficulty]}</Badge>
      <Badge variant={CALVING_HEALTH_TONE[r.healthStatus]}>{CALVING_HEALTH_LABELS[r.healthStatus]}</Badge>
    </>
  );

  return (
    <div className="space-y-4">
      <KpiGrid className="lg:grid-cols-3">
        <KpiCard label="Calves recorded" value={formatNumber(records.length)} icon={Baby} tone="harvest" hint="Lifetime" />
        <KpiCard
          label="Last calving"
          value={last ? formatDate(last.calvingDate) : "—"}
          icon={CalendarHeart}
          tone="info"
          hint={last?.calfGender ? `${CALF_GENDER_LABELS[last.calfGender]} calf` : "No records"}
        />
        <KpiCard label="Offspring on farm" value={formatNumber(offspring.length)} icon={Users} tone="neutral" />
      </KpiGrid>

      <SectionCard title="Calving history" action={addButton} flush>
        {records.length === 0 ? (
          <EmptyState
            icon={Baby}
            title="No calving records"
            description="Record each calving to track fertility and calf health."
            action={addButton}
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {records.map((r) => (
                <li key={r.id} className="flex gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="font-medium text-foreground">{formatDate(r.calvingDate)}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.calfGender ? `${CALF_GENDER_LABELS[r.calfGender]} calf` : "Calf"}
                      {r.calfWeight ? ` · ${formatNumber(r.calfWeight, 1)} kg` : ""}
                      {r.bullName ? ` · Sire ${r.bullName}` : ""}
                    </p>
                    <div className="flex flex-wrap gap-1.5">{badges(r)}</div>
                    {r.notes && <p className="text-sm text-muted-foreground">{r.notes}</p>}
                  </div>
                  <RecordActions label={`calving ${formatDate(r.calvingDate)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Calving date</TableHead>
                    <TableHead>Sire</TableHead>
                    <TableHead>Calf</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="w-12 pr-6">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="pl-6">
                        {formatDate(r.calvingDate)}
                        {r.breedingDate && (
                          <div className="text-xs text-muted-foreground">Bred {formatDate(r.breedingDate)}</div>
                        )}
                      </TableCell>
                      <TableCell>{r.bullName || "—"}</TableCell>
                      <TableCell>{r.calfGender ? CALF_GENDER_LABELS[r.calfGender] : "—"}</TableCell>
                      <TableCell className="tabular text-right">{r.calfWeight ? `${formatNumber(r.calfWeight, 1)} kg` : "—"}</TableCell>
                      <TableCell>
                        <Badge variant={DIFFICULTY_TONE[r.calvingDifficulty]}>{DIFFICULTY_LABELS[r.calvingDifficulty]}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={CALVING_HEALTH_TONE[r.healthStatus]}>{CALVING_HEALTH_LABELS[r.healthStatus]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-muted-foreground">{r.notes || "—"}</TableCell>
                      <TableCell className="pr-6 text-right">
                        <RecordActions label={`calving ${formatDate(r.calvingDate)}`} onEdit={() => openEdit(r)} onDelete={() => void remove(r)} />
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
        <CalvingForm animal={animal} record={editing} livestock={livestock} onClose={() => setDialogOpen(false)} />
      </FormDialog>
    </div>
  );
}

const NONE = "none";

function CalvingForm({
  animal,
  record,
  livestock,
  onClose,
}: {
  animal: Livestock;
  record?: CalvingRecord;
  livestock: Livestock[];
  onClose: () => void;
}) {
  const [, setRecords] = useCollection("calvingRecords");
  const [calvingDate, setCalvingDate] = useState(toDateKey(record ? new Date(record.calvingDate) : new Date()));
  const [breedingDate, setBreedingDate] = useState(record?.breedingDate ? toDateKey(new Date(record.breedingDate)) : "");
  const [bullId, setBullId] = useState(record?.bullId ?? NONE);
  const [calfGender, setCalfGender] = useState<NonNullable<CalvingRecord["calfGender"]>>(record?.calfGender ?? "FEMALE");
  const [calfWeight, setCalfWeight] = useState(record?.calfWeight?.toString() ?? "");
  const [difficulty, setDifficulty] = useState<CalvingRecord["calvingDifficulty"]>(record?.calvingDifficulty ?? "EASY");
  const [health, setHealth] = useState<CalvingRecord["healthStatus"]>(record?.healthStatus ?? "HEALTHY");
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [errors, setErrors] = useState<{ calvingDate?: string; breedingDate?: string; calfWeight?: string }>({});

  const bullOptions = Object.fromEntries([
    [NONE, "Unknown / AI"],
    ...livestock
      .filter((a) => a.type === "CATTLE" && a.gender === "BULL")
      .map((a) => [a.id, `${a.tagNumber} · ${a.name || "Unnamed"}`]),
  ]) as Record<string, string>;

  const save = () => {
    const next: typeof errors = {};
    if (!calvingDate) next.calvingDate = "Enter the calving date.";
    else if (calvingDate > toDateKey()) next.calvingDate = "Date cannot be in the future.";
    if (breedingDate && calvingDate && breedingDate >= calvingDate) next.breedingDate = "Breeding must be before calving.";
    const weight = optionalNumber(calfWeight);
    if (weight !== undefined && (Number.isNaN(weight) || weight <= 0)) next.calfWeight = "Enter a weight above 0.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const bull = bullId !== NONE ? livestock.find((a) => a.id === bullId) : undefined;
    const saved: CalvingRecord = {
      ...record,
      id: record?.id ?? newId("calv"),
      motherId: animal.id,
      calvingDate: fromDateKey(calvingDate),
      breedingDate: breedingDate ? fromDateKey(breedingDate) : undefined,
      bullId: bull?.id,
      bullName: bull ? displayName(bull) : undefined,
      calfGender,
      calfWeight: weight,
      calvingDifficulty: difficulty,
      healthStatus: health,
      notes: notes.trim() || undefined,
    };
    setRecords((prev) => (record ? prev.map((r) => (r.id === record.id ? saved : r)) : [saved, ...prev]));
    toast.success(record ? "Calving record updated" : `Calving recorded for ${displayName(animal)}`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{record ? "Edit calving record" : "Record calving"}</DialogTitle>
        <DialogDescription>Calving event for {displayName(animal)}.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Calving date" htmlFor="calvingDate" required error={errors.calvingDate}>
          <Input
            id="calvingDate"
            type="date"
            max={toDateKey()}
            value={calvingDate}
            onChange={(e) => setCalvingDate(e.target.value)}
            aria-invalid={Boolean(errors.calvingDate)}
          />
        </Field>
        <Field label="Breeding date" htmlFor="breedingDate" hint="Optional" error={errors.breedingDate}>
          <Input
            id="breedingDate"
            type="date"
            value={breedingDate}
            onChange={(e) => setBreedingDate(e.target.value)}
            aria-invalid={Boolean(errors.breedingDate)}
          />
        </Field>
        <Field label="Sire (bull)" htmlFor="bullId">
          <OptionSelect id="bullId" value={bullId} onChange={setBullId} options={bullOptions} />
        </Field>
        <Field label="Calf sex" htmlFor="calfGender" required>
          <OptionSelect id="calfGender" value={calfGender} onChange={setCalfGender} options={CALF_GENDER_LABELS} />
        </Field>
        <Field label="Calf weight (kg)" htmlFor="calfWeight" hint="Optional" error={errors.calfWeight}>
          <Input
            id="calfWeight"
            type="number"
            inputMode="decimal"
            step="0.1"
            min={0}
            value={calfWeight}
            onChange={(e) => setCalfWeight(e.target.value)}
            placeholder="e.g. 32"
            aria-invalid={Boolean(errors.calfWeight)}
          />
        </Field>
        <Field label="Difficulty" htmlFor="calvingDifficulty" required>
          <OptionSelect id="calvingDifficulty" value={difficulty} onChange={setDifficulty} options={DIFFICULTY_LABELS} />
        </Field>
        <Field label="Outcome" htmlFor="calvingHealth" required>
          <OptionSelect id="calvingHealth" value={health} onChange={setHealth} options={CALVING_HEALTH_LABELS} />
        </Field>
        <Field label="Notes" htmlFor="calvingNotes" hint="Optional" className="sm:col-span-2">
          <Textarea id="calvingNotes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observations about the calving" />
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
