"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { newId, useDB } from "@/lib/store";
import { formatDate, formatKobo, toDateKey } from "@/lib/format";
import { ACC } from "@/lib/accounting/chartOfAccounts";
import { fromKobo, isLocked, toKobo } from "@/lib/accounting/ledger";
import { acquireFixedAsset, saveFixedAsset } from "@/lib/accounting/actions";
import type { FixedAsset } from "@/lib/accounting/types";
import { CATEGORIES, categoryFor, type AssetCategory } from "./assetHelpers";
import { cn } from "@/lib/utils";

type PayMode = "BOOKED" | "POST";

const CREDIT_ACCOUNTS = [
  { value: ACC.BANK, label: "1720 Bank — current account" },
  { value: ACC.CASH, label: "1710 Cash on hand" },
  { value: ACC.AP, label: "2100 Trade payables (on credit)" },
];

interface FormState {
  name: string;
  category: AssetCategory;
  acquisitionDate: string;
  cost: string;
  residual: string;
  lifeYears: string;
  notes: string;
  mode: PayMode;
  creditAccount: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

function toForm(asset: FixedAsset | undefined, defaultLifeMonths: number): FormState {
  return {
    name: asset?.name ?? "",
    category: (asset && categoryFor(asset.assetAccount)) || "EQUIPMENT",
    acquisitionDate: asset?.acquisitionDate ?? toDateKey(),
    cost: asset ? String(fromKobo(asset.cost)) : "",
    residual: asset ? String(fromKobo(asset.residualValue)) : "0",
    lifeYears: String(Number(((asset?.usefulLifeMonths ?? defaultLifeMonths) / 12).toFixed(2))),
    notes: asset?.notes ?? "",
    mode: "BOOKED",
    creditAccount: ACC.BANK,
  };
}

export function AssetFormDialog({
  open,
  onOpenChange,
  asset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit mode */
  asset?: FixedAsset;
}) {
  const settings = useDB((d) => d.ledger.accountingSettings);
  const [form, setForm] = useState<FormState>(() => toForm(asset, settings.defaultEquipmentLifeMonths));
  const [errors, setErrors] = useState<Errors>({});
  const editing = !!asset;
  /** Cost, date and account of procurement assets follow the purchase record. */
  const fromProcurement = !!asset?.sourceKey?.startsWith("purchase:");

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const setCategory = (c: AssetCategory) => {
    setForm((f) => ({ ...f, category: c, lifeYears: c === "LAND" ? "0" : f.lifeYears === "0" ? String(settings.defaultEquipmentLifeMonths / 12) : f.lifeYears }));
    setErrors((e) => ({ ...e, category: undefined, lifeYears: undefined }));
  };

  const cat = CATEGORIES.find((c) => c.value === form.category)!;
  const costK = toKobo(Number(form.cost) || 0);
  const residualK = toKobo(Number(form.residual) || 0);
  const lifeMonths = Math.round((Number(form.lifeYears) || 0) * 12);
  const monthly = lifeMonths > 0 && costK > residualK ? Math.round((costK - residualK) / lifeMonths) : 0;

  const validate = (): boolean => {
    const e: Errors = {};
    if (!form.name.trim()) e.name = "Enter the asset name, e.g. Feed mill 2 t/hr";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.acquisitionDate)) e.acquisitionDate = "Choose the acquisition date";
    else if (form.acquisitionDate > toDateKey()) e.acquisitionDate = "Can’t be in the future";
    else if (!editing && form.mode === "POST" && isLocked(form.acquisitionDate, settings))
      e.acquisitionDate = `The period through ${formatDate(settings.lockedThrough ?? "")} is locked. Use “Already in the books” or a later date.`;
    const cost = Number(form.cost);
    if (form.cost.trim() === "" || !Number.isFinite(cost) || cost <= 0) e.cost = "Enter the cost in naira";
    const residual = Number(form.residual || 0);
    if (!Number.isFinite(residual) || residual < 0) e.residual = "Enter 0 or more";
    else if (cost > 0 && residual >= cost) e.residual = "Residual value must be less than cost";
    const life = Number(form.lifeYears);
    if (form.lifeYears.trim() === "" || !Number.isFinite(life) || life < 0) e.lifeYears = "Enter the useful life in years";
    else if (form.category === "LAND" && life > 0) e.lifeYears = "Land is not depreciated (IAS 16.58) — use 0";
    else if (form.category !== "LAND" && life === 0) e.lifeYears = "Only land has an unlimited life — enter the expected years of use";
    else if (life > 100) e.lifeYears = "Enter 100 years or less";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const base: Omit<FixedAsset, "id"> = {
      name: form.name.trim(),
      assetAccount: cat.assetAccount,
      accumDepAccount: cat.accumDepAccount,
      acquisitionDate: form.acquisitionDate,
      cost: costK,
      residualValue: residualK,
      usefulLifeMonths: lifeMonths,
      method: "STRAIGHT_LINE",
      notes: form.notes.trim() || undefined,
    };
    try {
      if (asset) {
        saveFixedAsset({ ...asset, ...base });
        toast.success(`${base.name} updated`);
      } else if (form.mode === "POST") {
        acquireFixedAsset(base, form.creditAccount);
        toast.success(`${base.name} added`, { description: `Purchase posted: Dr ${cat.assetAccount} / Cr ${form.creditAccount} ${formatKobo(costK)}` });
      } else {
        saveFixedAsset({ ...base, id: newId("fa") });
        toast.success(`${base.name} added to the register`, { description: "No journal posted — the cost is already in the books." });
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the asset");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${asset.name}` : "Add asset"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Cost and acquisition date can’t change once depreciation has been charged."
              : "Property, plant and equipment is carried at cost less accumulated depreciation (IAS 16), straight-line from the month after acquisition."}
          </DialogDescription>
        </DialogHeader>

        <form
          id="asset-form"
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Asset name" htmlFor="fa-name" required error={errors.name} className="sm:col-span-2">
            <Input id="fa-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Solar borehole pump" aria-invalid={!!errors.name} />
          </Field>
          <Field label="Category" required hint={fromProcurement ? "Set by the procurement record." : `Posts to ${cat.assetAccount}${form.category === "LAND" ? "" : `, depreciation to ${cat.accumDepAccount}`}`}>
            <Select disabled={fromProcurement} value={form.category} onValueChange={(v) => v && setCategory(v as AssetCategory)}>
              <SelectTrigger aria-label="Category">
                <SelectValue>{`${cat.assetAccount} ${cat.label}`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.assetAccount} {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label="Acquisition date"
            htmlFor="fa-date"
            required
            error={errors.acquisitionDate}
            hint={fromProcurement ? "Change it on the procurement record." : undefined}
          >
            <Input
              id="fa-date"
              type="date"
              max={toDateKey()}
              disabled={fromProcurement}
              value={form.acquisitionDate}
              onChange={(e) => set("acquisitionDate", e.target.value)}
              aria-invalid={!!errors.acquisitionDate}
            />
          </Field>
          <Field label="Cost (₦)" htmlFor="fa-cost" required error={errors.cost} hint={fromProcurement ? "Change it on the procurement record." : "Purchase price plus delivery and installation."}>
            <Input id="fa-cost" disabled={fromProcurement} type="number" inputMode="decimal" min={0} step="0.01" value={form.cost} onChange={(e) => set("cost", e.target.value)} aria-invalid={!!errors.cost} />
          </Field>
          <Field label="Residual value (₦)" htmlFor="fa-res" error={errors.residual} hint="Expected resale value at the end of its life.">
            <Input id="fa-res" type="number" inputMode="decimal" min={0} step="0.01" value={form.residual} onChange={(e) => set("residual", e.target.value)} aria-invalid={!!errors.residual} />
          </Field>
          <Field
            label="Useful life (years)"
            htmlFor="fa-life"
            required
            error={errors.lifeYears}
            hint={form.category === "LAND" ? "Land is not depreciated." : monthly ? `${formatKobo(monthly)} a month` : undefined}
          >
            <Input
              id="fa-life"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              disabled={form.category === "LAND"}
              value={form.lifeYears}
              onChange={(e) => set("lifeYears", e.target.value)}
              aria-invalid={!!errors.lifeYears}
            />
          </Field>
          <Field label="Notes" htmlFor="fa-notes">
            <Textarea id="fa-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Serial no., supplier, location" />
          </Field>

          {!editing && (
            <fieldset className="space-y-3 sm:col-span-2">
              <legend className="mb-2 text-sm font-medium text-foreground">How was it paid?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { v: "BOOKED", t: "Already in the books", d: "It came through procurement or the opening balances. Adds it to the register only." },
                    { v: "POST", t: "Post the purchase now", d: "Bought outside procurement. Posts Dr PPE / Cr bank, cash or payables." },
                  ] as const
                ).map((o) => (
                  <label
                    key={o.v}
                    className={cn(
                      "flex min-h-11 cursor-pointer gap-3 rounded-lg border p-3 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      form.mode === o.v ? "border-primary bg-secondary" : "hover:bg-muted/50"
                    )}
                  >
                    <input type="radio" name="fa-mode" value={o.v} checked={form.mode === o.v} onChange={() => set("mode", o.v)} className="mt-0.5 accent-primary" />
                    <span>
                      <span className="block font-medium text-foreground">{o.t}</span>
                      <span className="block text-xs text-muted-foreground">{o.d}</span>
                    </span>
                  </label>
                ))}
              </div>
              {form.mode === "POST" && (
                <Field label="Paid from / credit account" required>
                  <Select value={form.creditAccount} onValueChange={(v) => v && set("creditAccount", v)}>
                    <SelectTrigger aria-label="Credit account">
                      <SelectValue>{CREDIT_ACCOUNTS.find((c) => c.value === form.creditAccount)?.label}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {CREDIT_ACCOUNTS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </fieldset>
          )}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="asset-form">
            {editing ? "Save changes" : form.mode === "POST" ? "Add & post purchase" : "Add to register"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
