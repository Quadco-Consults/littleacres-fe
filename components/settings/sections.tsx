"use client";

import { useState } from "react";
import { Bell, Building2, Download, Egg, Globe, RotateCcw, Database, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ImageUpload } from "@/components/ui/image-upload";
import { getDB, resetDB } from "@/lib/store";
import { formatCurrency, toDateKey } from "@/lib/format";
import type { FarmSettings } from "@/lib/data/types";
import { parseNumber, SettingsSection } from "./SettingsSection";

export interface SectionProps {
  settings: FarmSettings;
  onSave: (patch: Partial<FarmSettings>, message: string) => void;
}

// ------------------------------------------------------------ farm profile

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NG_PHONE = /^(\+234|0)[789][01]\d{8}$/;

export function FarmProfileSection({ settings, onSave }: SectionProps) {
  const initial = {
    farmName: settings.farmName,
    farmAddress: settings.farmAddress,
    farmPhone: settings.farmPhone,
    farmEmail: settings.farmEmail,
    farmLogo: settings.farmLogo,
  };
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof initial, string>>>({});
  const dirty = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => draft[k] !== initial[k]);

  const set = <K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const save = () => {
    const next: typeof errors = {};
    if (!draft.farmName.trim()) next.farmName = "Enter the farm name";
    if (!draft.farmAddress.trim()) next.farmAddress = "Enter the farm address";
    if (draft.farmPhone.trim() && !NG_PHONE.test(draft.farmPhone.replace(/[\s-]/g, "")))
      next.farmPhone = "Use a Nigerian number, e.g. +234 803 123 4567 or 0803 123 4567";
    if (draft.farmEmail.trim() && !EMAIL.test(draft.farmEmail.trim())) next.farmEmail = "Enter a valid email address";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Check the highlighted fields");
      return;
    }
    onSave(
      {
        farmName: draft.farmName.trim(),
        farmAddress: draft.farmAddress.trim(),
        farmPhone: draft.farmPhone.trim(),
        farmEmail: draft.farmEmail.trim().toLowerCase(),
        farmLogo: draft.farmLogo,
      },
      "Farm profile saved"
    );
  };

  return (
    <SettingsSection
      id="farm"
      icon={Building2}
      title="Farm profile"
      description="Name and contact details shown in the app and on receipts."
      dirty={dirty}
      onSave={save}
      onDiscard={() => {
        setDraft(initial);
        setErrors({});
      }}
    >
      <Field label="Farm name" htmlFor="farm-name" required error={errors.farmName}>
        <Input
          id="farm-name"
          value={draft.farmName}
          onChange={(e) => set("farmName", e.target.value)}
          aria-invalid={!!errors.farmName}
          autoComplete="organization"
        />
      </Field>
      <Field label="Address" htmlFor="farm-address" required error={errors.farmAddress}>
        <Input
          id="farm-address"
          value={draft.farmAddress}
          onChange={(e) => set("farmAddress", e.target.value)}
          aria-invalid={!!errors.farmAddress}
          autoComplete="street-address"
        />
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Phone" htmlFor="farm-phone" error={errors.farmPhone}>
          <Input
            id="farm-phone"
            type="tel"
            inputMode="tel"
            value={draft.farmPhone}
            onChange={(e) => set("farmPhone", e.target.value)}
            placeholder="+234 803 123 4567"
            aria-invalid={!!errors.farmPhone}
            autoComplete="tel"
          />
        </Field>
        <Field label="Email" htmlFor="farm-email" error={errors.farmEmail}>
          <Input
            id="farm-email"
            type="email"
            inputMode="email"
            value={draft.farmEmail}
            onChange={(e) => set("farmEmail", e.target.value)}
            placeholder="info@yourfarm.ng"
            aria-invalid={!!errors.farmEmail}
            autoComplete="email"
          />
        </Field>
      </div>
      <ImageUpload
        value={draft.farmLogo ?? undefined}
        onChange={(v) => set("farmLogo", v)}
        variant="square"
        label="Farm logo"
        description="PNG, JPG or WebP up to 1 MB. Stored on this device."
        maxSizeMB={1}
      />
    </SettingsSection>
  );
}

// --------------------------------------------------------- numeric sections

type NumericKey = {
  [K in keyof FarmSettings]: FarmSettings[K] extends number ? K : never;
}[keyof FarmSettings];

interface NumberSpec {
  key: NumericKey;
  label: string;
  unit: string;
  hint: React.ReactNode;
  min: number;
  max?: number;
  integer?: boolean;
  step: string;
}

function NumberSettingsSection({
  id,
  icon,
  title,
  description,
  specs,
  settings,
  onSave,
  message,
  extra,
}: SectionProps & {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  specs: NumberSpec[];
  message: string;
  extra?: React.ReactNode;
}) {
  const initial = Object.fromEntries(specs.map((s) => [s.key, String(settings[s.key])])) as Record<NumericKey, string>;
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<NumericKey, string>>>({});
  const dirty = specs.some((s) => draft[s.key] !== initial[s.key]);

  const save = () => {
    const patch: Partial<Record<NumericKey, number>> = {};
    const next: typeof errors = {};
    for (const s of specs) {
      const r = parseNumber(draft[s.key], { min: s.min, max: s.max, integer: s.integer, label: s.label });
      if (r.error !== undefined) next[s.key] = r.error;
      else patch[s.key] = r.value;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Check the highlighted fields");
      return;
    }
    onSave(patch, message);
  };

  return (
    <SettingsSection
      id={id}
      icon={icon}
      title={title}
      description={description}
      dirty={dirty}
      onSave={save}
      onDiscard={() => {
        setDraft(initial);
        setErrors({});
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {specs.map((s) => (
          <Field
            key={s.key}
            label={`${s.label} (${s.unit})`}
            htmlFor={`setting-${s.key}`}
            required
            hint={s.hint}
            error={errors[s.key]}
          >
            <Input
              id={`setting-${s.key}`}
              type="number"
              inputMode={s.integer ? "numeric" : "decimal"}
              min={s.min}
              max={s.max}
              step={s.step}
              value={draft[s.key]}
              aria-invalid={!!errors[s.key]}
              onChange={(e) => {
                const value = e.target.value;
                setDraft((d) => ({ ...d, [s.key]: value }));
                setErrors((er) => ({ ...er, [s.key]: undefined }));
              }}
            />
          </Field>
        ))}
      </div>
      {extra}
    </SettingsSection>
  );
}

const POULTRY_SPECS: NumberSpec[] = [
  { key: "kgPerBag", label: "Feed bag weight", unit: "kg", hint: "Converts feed in kg to bags in the daily log and stock.", min: 1, max: 100, step: "0.5" },
  { key: "feedPricePerBag", label: "Feed price per bag", unit: "₦", hint: "Used for feed-cost estimates on batches.", min: 0, integer: true, step: "50" },
  { key: "layerMaturityWeeks", label: "Point of lay", unit: "weeks", hint: "Age at which layer flocks are expected to start laying.", min: 14, max: 30, integer: true, step: "1" },
  { key: "mortalityAlertPercent", label: "Daily mortality alert", unit: "% of flock", hint: "Flag a batch when one day's deaths exceed this share.", min: 0, max: 100, step: "0.1" },
  { key: "eggsPerCrate", label: "Eggs per crate", unit: "eggs", hint: "Standard Nigerian crate holds 30.", min: 1, max: 60, integer: true, step: "1" },
  { key: "eggWeightG", label: "Average egg weight", unit: "g", hint: "For egg-mass and feed-conversion estimates.", min: 30, max: 90, step: "1" },
  { key: "broilerTargetWeightKg", label: "Broiler target weight", unit: "kg", hint: "Live weight at which broilers are market-ready.", min: 0.5, max: 6, step: "0.1" },
];

export function PoultrySection(props: SectionProps) {
  return (
    <NumberSettingsSection
      {...props}
      id="poultry"
      icon={Egg}
      title="Poultry & feed"
      description="Defaults used by the daily log, batch metrics and stock."
      specs={POULTRY_SPECS}
      message="Poultry settings saved"
    />
  );
}

const FINANCE_SPECS: NumberSpec[] = [
  { key: "taxRatePercent", label: "VAT rate", unit: "%", hint: "Nigerian standard VAT is 7.5%.", min: 0, max: 100, step: "0.1" },
  { key: "paymentTermsDays", label: "Payment terms", unit: "days", hint: "Default credit period before a pending sale is overdue.", min: 0, max: 365, integer: true, step: "1" },
];

export function FinanceSection(props: SectionProps) {
  return (
    <NumberSettingsSection
      {...props}
      id="finance"
      icon={Wallet}
      title="Sales & finance"
      description="Defaults for invoices and customer payments."
      specs={FINANCE_SPECS}
      message="Finance settings saved"
      extra={
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          All amounts are in Nigerian Naira, e.g. {formatCurrency(12500)}.
        </p>
      }
    />
  );
}

// ------------------------------------------------------------------ alerts

const ALERTS: { key: keyof FarmSettings["notifications"]; label: string; description: string }[] = [
  { key: "lowStock", label: "Low stock", description: "Feed, medicine or supplies at or below reorder level." },
  { key: "vaccinationReminders", label: "Vaccinations due", description: "Upcoming and overdue doses for each batch." },
  { key: "highMortality", label: "High mortality", description: "A day's deaths above the mortality alert threshold." },
  { key: "dailySummary", label: "Daily summary", description: "End-of-day totals for eggs, feed and deaths." },
];

export function AlertsSection({ settings, onSave }: SectionProps) {
  const initial = settings.notifications;
  const [draft, setDraft] = useState(initial);
  const dirty = ALERTS.some((a) => draft[a.key] !== initial[a.key]);

  return (
    <SettingsSection
      id="alerts"
      icon={Bell}
      title="Alerts"
      description="Choose which alerts the farm team receives in the app."
      dirty={dirty}
      onSave={() => onSave({ notifications: draft }, "Alert preferences saved")}
      onDiscard={() => setDraft(initial)}
    >
      <ul className="-my-2 divide-y">
        {ALERTS.map((a) => (
          <li key={a.key} className="flex min-h-14 items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p id={`alert-${a.key}`} className="text-sm font-medium text-foreground">
                {a.label}
              </p>
              <p id={`alert-${a.key}-desc`} className="text-xs text-muted-foreground">
                {a.description}
              </p>
            </div>
            <Switch
              checked={draft[a.key]}
              onCheckedChange={(checked) => setDraft((d) => ({ ...d, [a.key]: checked }))}
              aria-labelledby={`alert-${a.key}`}
              aria-describedby={`alert-${a.key}-desc`}
            />
          </li>
        ))}
      </ul>
      <div className="rounded-lg border border-dashed px-3 py-3">
        <p className="text-sm font-medium text-foreground">Delivery channels</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="success">In app: on</Badge>
          <Badge variant="neutral">Email: coming soon</Badge>
          <Badge variant="neutral">SMS: coming soon</Badge>
        </div>
      </div>
    </SettingsSection>
  );
}

// ---------------------------------------------------------------- regional

const REGIONAL: [string, string][] = [
  ["Currency", "Nigerian Naira (₦)"],
  ["Date format", "DD-MMM-YYYY (09-May-2026)"],
  ["Time zone", "Africa/Lagos (WAT, UTC+1)"],
  ["Week starts", "Monday"],
  ["Units", "Metric (kg, litres)"],
  ["Language", "English"],
];

export function RegionalSection() {
  return (
    <SettingsSection
      id="regional"
      icon={Globe}
      title="Regional format"
      description="Fixed for Nigerian operations so every report reads the same."
    >
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {REGIONAL.map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-3 border-b pb-2 sm:block sm:border-0 sm:pb-0">
            <dt className="text-xs font-medium text-muted-foreground">{term}</dt>
            <dd className="text-sm text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}

// --------------------------------------------------------------- demo data

export function DemoDataSection() {
  const confirm = useConfirm();

  const exportData = () => {
    // Session is left out: the backup is farm data, not who is signed in.
    const data = { ...getDB(), session: undefined };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `littleacres-backup-${toDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Backup downloaded");
  };

  const reset = async () => {
    const ok = await confirm({
      title: "Reset demo data?",
      description:
        "All batches, logs, sales, stock and settings on this device are replaced with the original demo data. You stay signed in. Export a backup first if you want to keep your entries.",
      confirmLabel: "Reset data",
      destructive: true,
    });
    if (!ok) return;
    resetDB();
    toast.success("Demo data restored");
  };

  return (
    <SettingsSection
      id="data"
      icon={Database}
      title="Demo data"
      description="Data is saved in this browser only. Back it up or start over."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Export data (JSON)</p>
          <p className="text-xs text-muted-foreground">Download every record as a backup file.</p>
        </div>
        <Button variant="outline" onClick={exportData}>
          <Download aria-hidden />
          Export data
        </Button>
      </div>
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Reset demo data</p>
          <p className="text-xs text-muted-foreground">Replace everything with the original sample farm.</p>
        </div>
        <Button variant="destructive" onClick={reset}>
          <RotateCcw aria-hidden />
          Reset demo data
        </Button>
      </div>
    </SettingsSection>
  );
}
