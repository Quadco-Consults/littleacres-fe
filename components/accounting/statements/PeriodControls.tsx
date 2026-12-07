"use client";

import { Field } from "@/components/shared/Page";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export const PRESET_LABELS = {
  thisMonth: "This month",
  lastMonth: "Last month",
  thisQuarter: "Quarter to date",
  ytd: "Year to date",
  lastYear: "Last financial year",
  custom: "Custom dates",
} as const;

export type PresetKey = keyof typeof PRESET_LABELS;

export function isPresetKey(v: string | null): v is PresetKey {
  return !!v && v in PRESET_LABELS;
}

interface Props {
  preset: PresetKey;
  from: string;
  to: string;
  comparatives: boolean;
  /** Financial position / trial balance read the period end as "as at". */
  asAtOnly: boolean;
  error?: string;
  onPreset: (p: PresetKey) => void;
  onCustom: (from: string, to: string) => void;
  onComparatives: (on: boolean) => void;
  comparativeHint: string;
}

export function PeriodControls({ preset, from, to, comparatives, asAtOnly, error, onPreset, onCustom, onComparatives, comparativeHint }: Props) {
  return (
    <div className="grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2 sm:p-4 lg:flex lg:flex-wrap lg:items-end print:hidden">
      <Field label="Period" htmlFor="period-preset" className="lg:w-52">
        <Select items={PRESET_LABELS} value={preset} onValueChange={(v) => v && isPresetKey(v) && onPreset(v)}>
          <SelectTrigger id="period-preset" aria-label="Reporting period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESET_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3 lg:flex">
        <Field label="From" htmlFor="period-from" className="lg:w-40">
          <Input
            id="period-from"
            type="date"
            value={from}
            max={to}
            onChange={(e) => e.target.value && onCustom(e.target.value, to)}
            aria-invalid={!!error}
          />
        </Field>
        <Field label={asAtOnly ? "To (as at)" : "To"} htmlFor="period-to" className="lg:w-40">
          <Input
            id="period-to"
            type="date"
            value={to}
            min={from}
            onChange={(e) => e.target.value && onCustom(from, e.target.value)}
            aria-invalid={!!error}
          />
        </Field>
        {error && (
          <p role="alert" className="col-span-2 text-xs font-medium text-danger lg:hidden">
            {error}
          </p>
        )}
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1 sm:col-span-2 lg:ml-auto lg:min-h-9">
        <Switch checked={comparatives} onCheckedChange={(c) => onComparatives(c)} aria-label="Show comparatives" />
        <span className="text-sm">
          <span className="font-medium text-foreground">Show comparatives</span>
          <span className="block text-xs text-muted-foreground">{comparativeHint}</span>
        </span>
      </label>
      {error && (
        <p role="alert" className="hidden text-xs font-medium text-danger lg:block lg:basis-full">
          {error}
        </p>
      )}
    </div>
  );
}
