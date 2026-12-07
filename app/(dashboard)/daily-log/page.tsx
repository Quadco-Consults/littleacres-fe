"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { addDays, format, isToday, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Egg,
  Minus,
  Package,
  Plus,
  Save,
  Skull,
  Trash2,
  Wheat,
} from "lucide-react";
import { Page, PageHeader, EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useDB } from "@/lib/store";
import { saveDay } from "@/lib/data/actions";
import { activeBatches, batchAge, feedCost, feedPerBirdGrams, hdpPercent, isLaying } from "@/lib/data/metrics";
import { formatCurrency, formatNumber, toDateKey } from "@/lib/format";
import type { Batch, FarmSettings, ItemUsage } from "@/lib/data/types";

interface EntryDraft {
  mortality: string;
  feedKg: string;
  eggsCollected: string;
  observations: string;
}

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// --------------------------------------------------------------- date bar

function DateBar({ date, onChange, loggedDates }: { date: string; onChange: (d: string) => void; loggedDates: Set<string> }) {
  const d = parseISO(date);
  const today = toDateKey();
  const days = Array.from({ length: 7 }, (_, i) => toDateKey(addDays(new Date(), i - 6)));

  return (
    <div className="space-y-3 rounded-xl border bg-card p-3 shadow-xs sm:p-4">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => onChange(toDateKey(addDays(d, -1)))}>
          <ChevronLeft />
        </Button>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="truncate text-base font-semibold">{isToday(d) ? "Today" : format(d, "EEEE")}</p>
          <p className="text-sm text-muted-foreground">{format(d, "dd-MMM-yyyy")}</p>
        </div>
        <Input
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="hidden w-44 sm:block"
          aria-label="Pick a date"
        />
        <Button
          variant="outline"
          size="icon"
          aria-label="Next day"
          disabled={date >= today}
          onClick={() => onChange(toDateKey(addDays(d, 1)))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Last 7 days">
        {days.map((day) => {
          const active = day === date;
          const logged = loggedDates.has(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => onChange(day)}
              aria-pressed={active}
              aria-label={`${format(parseISO(day), "EEEE dd MMM")}${logged ? ", recorded" : ", not recorded"}`}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg text-xs transition-colors",
                active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              <span className={cn("font-medium", !active && "text-muted-foreground")}>{format(parseISO(day), "EEEEE")}</span>
              <span className="tabular text-sm font-semibold">{format(parseISO(day), "d")}</span>
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  logged ? (active ? "bg-primary-foreground" : "bg-success") : active ? "bg-primary-foreground/40" : "bg-border",
                )}
                aria-hidden
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- batch card

function Stepper({ id, value, onChange, max }: { id: string; value: string; onChange: (v: string) => void; max: number }) {
  const n = num(value);
  return (
    <div className="flex items-stretch">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="rounded-r-none"
        aria-label="One less death"
        disabled={n <= 0}
        onClick={() => onChange(String(Math.max(0, n - 1)))}
      >
        <Minus />
      </Button>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-none border-x-0 text-center tabular"
        placeholder="0"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="rounded-l-none"
        aria-label="One more death"
        onClick={() => onChange(String(n + 1))}
      >
        <Plus />
      </Button>
    </div>
  );
}

function BatchEntryCard({
  batch,
  draft,
  onChange,
  settings,
  date,
  errors,
  openingCount,
}: {
  batch: Batch;
  /** Birds at the start of this day (current count + deaths already saved for the day). */
  openingCount: number;
  draft: EntryDraft;
  onChange: (patch: Partial<EntryDraft>) => void;
  settings: FarmSettings;
  date: string;
  errors: Partial<Record<keyof EntryDraft, string>>;
}) {
  const day = parseISO(date);
  const laying = isLaying(batch, settings, day);
  const age = batchAge(batch.arrivalDate, day);
  const deaths = num(draft.mortality);
  const feed = num(draft.feedKg);
  const eggs = num(draft.eggsCollected);
  const closing = Math.max(0, openingCount - deaths);
  const gPerBird = feedPerBirdGrams(feed, closing);
  const deathPct = openingCount ? (deaths / openingCount) * 100 : 0;
  const highMortality = deathPct >= settings.mortalityAlertPercent;
  const [showNotes, setShowNotes] = useState(!!draft.observations);

  return (
    <article className="rounded-xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link href={`/batches/${batch.id}`} className="text-base font-semibold hover:underline">
              {batch.batchCode}
            </Link>
            <Badge variant={batch.type === "LAYER" ? "harvest" : "info"}>{batch.type === "LAYER" ? "Layer" : "Broiler"}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {batch.breed} · {age.weeks}w {age.days}d · {formatNumber(openingCount)} birds at start of day
          </p>
        </div>
        {highMortality && (
          <Badge variant="danger">
            <AlertTriangle aria-hidden /> High mortality ({deathPct.toFixed(2)}%)
          </Badge>
        )}
      </header>

      <div className="grid gap-4 p-4 sm:grid-cols-3">
        <Field label="Deaths" htmlFor={`m-${batch.id}`} error={errors.mortality} hint={`Closing stock ${formatNumber(closing)}`}>
          <Stepper id={`m-${batch.id}`} value={draft.mortality} onChange={(v) => onChange({ mortality: v })} max={openingCount} />
        </Field>

        <Field
          label="Feed used (kg)"
          htmlFor={`f-${batch.id}`}
          error={errors.feedKg}
          hint={
            feed > 0
              ? `${formatNumber(feed / settings.kgPerBag, 1)} bags · ${formatNumber(gPerBird)} g/bird`
              : `Bags are ${settings.kgPerBag} kg`
          }
        >
          <div className="flex gap-2">
            <Input
              id={`f-${batch.id}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              placeholder="0"
              value={draft.feedKg}
              onChange={(e) => onChange({ feedKg: e.target.value })}
              className="tabular"
            />
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => onChange({ feedKg: String(feed + settings.kgPerBag) })}
              aria-label={`Add one ${settings.kgPerBag} kg bag`}
            >
              +1 bag
            </Button>
          </div>
        </Field>

        {laying ? (
          <Field
            label="Eggs collected"
            htmlFor={`e-${batch.id}`}
            error={errors.eggsCollected}
            hint={
              eggs > 0
                ? `HDP ${hdpPercent(eggs, closing).toFixed(1)}% · ${formatNumber(eggs / settings.eggsPerCrate, 1)} crates`
                : "Hen-day production is calculated for you"
            }
          >
            <Input
              id={`e-${batch.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="0"
              value={draft.eggsCollected}
              onChange={(e) => onChange({ eggsCollected: e.target.value })}
              className="tabular"
            />
          </Field>
        ) : (
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground">Eggs collected</p>
            <p className="flex min-h-11 items-center rounded-lg bg-muted px-3 text-sm text-muted-foreground md:min-h-9">
              {batch.type === "LAYER"
                ? `Not laying yet (point of lay at ${settings.layerMaturityWeeks} weeks)`
                : "Broilers — no eggs"}
            </p>
          </div>
        )}

        <div className="sm:col-span-3">
          {showNotes ? (
            <Field label="Notes for this batch" htmlFor={`o-${batch.id}`}>
              <Textarea
                id={`o-${batch.id}`}
                rows={2}
                placeholder="Symptoms, behaviour, water issues…"
                value={draft.observations}
                onChange={(e) => onChange({ observations: e.target.value })}
              />
            </Field>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 text-muted-foreground"
              onClick={() => setShowNotes(true)}
            >
              <Plus aria-hidden /> Add a note
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

// --------------------------------------------------------------- the form

function DayForm({ date, onDirtyChange }: { date: string; onDirtyChange: (dirty: boolean) => void }) {
  const batches = useDB((d) => d.batches);
  const dailyLogs = useDB((d) => d.dailyLogs);
  const farmDayLogs = useDB((d) => d.farmDayLogs);
  const inventory = useDB((d) => d.inventory);
  const settings = useDB((d) => d.settings);

  const active = useMemo(() => activeBatches(batches).filter((b) => toDateKey(b.arrivalDate) <= date), [batches, date]);
  const existingLogs = useMemo(() => dailyLogs.filter((l) => l.date === date), [dailyLogs, date]);
  const existingDay = farmDayLogs.find((d) => d.date === date);
  const lastSaved = existingLogs.reduce<Date | null>(
    (latest, l) => (!latest || l.createdAt > latest ? l.createdAt : latest),
    null,
  );

  const initialDrafts = () =>
    Object.fromEntries(
      active.map((b) => {
        const log = existingLogs.find((l) => l.batchId === b.id);
        return [
          b.id,
          {
            mortality: log?.mortality ? String(log.mortality) : "",
            feedKg: log?.feedKg ? String(log.feedKg) : "",
            eggsCollected: log?.eggsCollected ? String(log.eggsCollected) : "",
            observations: log?.observations ?? "",
          },
        ];
      }),
    ) as Record<string, EntryDraft>;

  const [drafts, setDrafts] = useState<Record<string, EntryDraft>>(initialDrafts);
  const [usage, setUsage] = useState<ItemUsage[]>(existingDay?.itemUsage ?? []);
  const [observations, setObservations] = useState(existingDay?.observations ?? "");
  const [errors, setErrors] = useState<Record<string, Partial<Record<keyof EntryDraft, string>>>>({});
  const [usageErrors, setUsageErrors] = useState<Record<number, string>>({});

  const markDirty = () => onDirtyChange(true);
  const patchDraft = (batchId: string, patch: Partial<EntryDraft>) => {
    setDrafts((d) => ({ ...d, [batchId]: { ...d[batchId]!, ...patch } }));
    setErrors((e) => ({ ...e, [batchId]: {} }));
    markDirty();
  };

  const totals = active.reduce(
    (t, b) => {
      const d = drafts[b.id];
      if (!d) return t;
      return { deaths: t.deaths + num(d.mortality), feed: t.feed + num(d.feedKg), eggs: t.eggs + num(d.eggsCollected) };
    },
    { deaths: 0, feed: 0, eggs: 0 },
  );
  const consumables = inventory.filter((i) => i.category !== "FEED");

  const validate = () => {
    const next: typeof errors = {};
    for (const b of active) {
      const d = drafts[b.id]!;
      const e: Partial<Record<keyof EntryDraft, string>> = {};
      const deaths = num(d.mortality);
      if (!Number.isInteger(Number(d.mortality || 0)) || Number(d.mortality || 0) < 0) e.mortality = "Enter a whole number";
      // Existing deaths for this day are already deducted from currentCount.
      const prev = existingLogs.find((l) => l.batchId === b.id)?.mortality ?? 0;
      if (deaths > b.currentCount + prev) e.mortality = `Can’t exceed ${formatNumber(b.currentCount + prev)} birds`;
      if (Number(d.feedKg || 0) < 0) e.feedKg = "Feed can’t be negative";
      const eggs = num(d.eggsCollected);
      const hens = b.currentCount + prev - deaths;
      if (eggs > hens) e.eggsCollected = `More eggs than hens (${formatNumber(hens)}) — check the count`;
      if (Object.keys(e).length) next[b.id] = e;
    }
    const ue: Record<number, string> = {};
    usage.forEach((u, i) => {
      if (!u.itemId && u.quantity > 0) ue[i] = "Choose an item";
      const item = inventory.find((x) => x.id === u.itemId);
      const prevQty = existingDay?.itemUsage.filter((p) => p.itemId === u.itemId).reduce((s, p) => s + p.quantity, 0) ?? 0;
      if (item && u.quantity > item.currentStock + prevQty) ue[i] = `Only ${item.currentStock + prevQty} ${item.unit} in stock`;
    });
    setErrors(next);
    setUsageErrors(ue);
    return Object.keys(next).length === 0 && Object.keys(ue).length === 0;
  };

  const onSave = () => {
    if (!validate()) {
      toast.error("Check the highlighted fields", { description: "Some numbers don’t add up." });
      document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const r = saveDay({
      date,
      entries: active.map((b) => ({
        batchId: b.id,
        mortality: num(drafts[b.id]!.mortality),
        feedKg: num(drafts[b.id]!.feedKg),
        eggsCollected: num(drafts[b.id]!.eggsCollected),
        observations: drafts[b.id]!.observations.trim(),
      })),
      itemUsage: usage,
      observations,
    });
    onDirtyChange(false);
    toast.success(`Log saved for ${format(parseISO(date), "dd MMM")}`, {
      description: `${r.totalMortality} deaths · ${formatNumber(r.totalFeedKg)} kg feed · ${formatNumber(r.totalEggs)} eggs. Bird counts and feed stock updated.`,
    });
  };

  if (active.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No active batches on this date"
        description="Add a batch first, then record mortality, feed and eggs here every day."
        action={
          <Button render={<Link href="/batches" />} nativeButton={false}>
            Go to batches
          </Button>
        }
      />
    );
  }

  const summaryStats = (
    <dl className="tabular grid grid-cols-3 gap-2 text-sm sm:flex sm:gap-6 xl:grid xl:grid-cols-1 xl:gap-3">
      <div className="flex items-center gap-1.5">
        <Skull className="size-4 text-danger" aria-hidden />
        <dt className="sr-only">Deaths</dt>
        <dd>
          <span className="font-semibold">{totals.deaths}</span> <span className="text-muted-foreground">deaths</span>
        </dd>
      </div>
      <div className="flex items-center gap-1.5">
        <Wheat className="size-4 text-harvest" aria-hidden />
        <dt className="sr-only">Feed</dt>
        <dd>
          <span className="font-semibold">{formatNumber(totals.feed)}</span> <span className="text-muted-foreground">kg</span>
          <span className="hidden text-muted-foreground sm:inline"> ≈ {formatCurrency(feedCost(totals.feed, settings))}</span>
        </dd>
      </div>
      <div className="flex items-center gap-1.5">
        <Egg className="size-4 text-info" aria-hidden />
        <dt className="sr-only">Eggs</dt>
        <dd>
          <span className="font-semibold">{formatNumber(totals.eggs)}</span> <span className="text-muted-foreground">eggs</span>
          <span className="hidden text-muted-foreground xl:inline">
            {" "}
            · {formatNumber(totals.eggs / settings.eggsPerCrate, 1)} crates
          </span>
        </dd>
      </div>
    </dl>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
      <div className="min-w-0 space-y-6">
        {lastSaved ? (
          <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            Recorded by {existingLogs[0]?.recordedBy} at {format(lastSaved, "HH:mm, dd MMM")}. Saving again updates it.
          </p>
        ) : (
          <p className="flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            Nothing recorded for this day yet.
          </p>
        )}

        <section aria-labelledby="flocks" className="space-y-3">
          <h2 id="flocks" className="text-lg font-semibold">
            Flocks
          </h2>
          {active.map((b) => (
            <BatchEntryCard
              key={b.id}
              batch={b}
              draft={drafts[b.id]!}
              onChange={(p) => patchDraft(b.id, p)}
              settings={settings}
              date={date}
              errors={errors[b.id] ?? {}}
              openingCount={b.currentCount + (existingLogs.find((l) => l.batchId === b.id)?.mortality ?? 0)}
            />
          ))}
        </section>

        <section aria-labelledby="consumables" className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="consumables" className="text-lg font-semibold">
                Medicine & supplies used
              </h2>
              <p className="text-sm text-muted-foreground">Deducted from inventory when you save.</p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setUsage((u) => [...u, { itemId: "", itemName: "", quantity: 0, purpose: "" }]);
                markDirty();
              }}
            >
              <Plus aria-hidden /> Add item
            </Button>
          </div>
          {usage.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              <Package className="mx-auto mb-2 size-5" aria-hidden />
              No medicine or supplies used.
            </p>
          ) : (
            <ul className="space-y-3">
              {usage.map((u, i) => {
                const item = inventory.find((x) => x.id === u.itemId);
                return (
                  <li key={i} className="grid gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-[2fr_1fr_2fr_auto] sm:items-end">
                    <Field label="Item" error={usageErrors[i]}>
                      <Select
                        value={u.itemId || null}
                        onValueChange={(v) => {
                          const it = inventory.find((x) => x.id === v);
                          setUsage((all) =>
                            all.map((x, j) => (j === i ? { ...x, itemId: v ?? "", itemName: it?.item ?? "" } : x)),
                          );
                          markDirty();
                        }}
                      >
                        <SelectTrigger aria-label="Item">
                          <SelectValue placeholder="Choose item">{item ? item.item : undefined}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {consumables.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.item} ({c.currentStock} {c.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label={`Quantity${item ? ` (${item.unit})` : ""}`}>
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        value={u.quantity || ""}
                        onChange={(e) => {
                          setUsage((all) => all.map((x, j) => (j === i ? { ...x, quantity: num(e.target.value) } : x)));
                          markDirty();
                        }}
                      />
                    </Field>
                    <Field label="Purpose">
                      <Input
                        value={u.purpose}
                        placeholder="e.g. Treatment for L-2026-001"
                        onChange={(e) => {
                          setUsage((all) => all.map((x, j) => (j === i ? { ...x, purpose: e.target.value } : x)));
                          markDirty();
                        }}
                      />
                    </Field>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove item"
                      className="justify-self-end text-muted-foreground hover:text-danger"
                      onClick={() => {
                        setUsage((all) => all.filter((_, j) => j !== i));
                        markDirty();
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="general" className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
          <h2 id="general" className="text-lg font-semibold">
            General observations
          </h2>
          <Textarea
            rows={3}
            aria-labelledby="general"
            placeholder="Weather, power, water supply, visitors, anything unusual…"
            value={observations}
            onChange={(e) => {
              setObservations(e.target.value);
              markDirty();
            }}
          />
        </section>

        {/* Sticky summary + save above the mobile tab bar (side panel takes over on xl) */}
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-1 lg:bottom-4 xl:hidden">
          <div className="flex flex-col gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-4">
            {summaryStats}
            <Button size="lg" onClick={onSave} className="w-full sm:w-auto">
              <Save aria-hidden /> {lastSaved ? "Update log" : "Save log"}
            </Button>
          </div>
        </div>
      </div>

      <aside className="hidden xl:sticky xl:top-24 xl:block" aria-label="Day summary">
        <div className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
          <div>
            <p className="text-sm font-semibold">Day summary</p>
            <p className="text-xs text-muted-foreground">{format(parseISO(date), "EEEE dd MMM yyyy")}</p>
          </div>
          {summaryStats}
          <Button size="lg" onClick={onSave} className="w-full">
            <Save aria-hidden /> {lastSaved ? "Update log" : "Save log"}
          </Button>
          <p className="text-xs text-muted-foreground">Saving updates bird counts, feed stock and the accounts.</p>
        </div>
      </aside>
    </div>
  );
}

export default function DailyLogPage() {
  const [date, setDate] = useState(() => toDateKey());
  const [dirty, setDirty] = useState(false);
  const confirm = useConfirm();
  const dailyLogs = useDB((d) => d.dailyLogs);
  const loggedDates = useMemo(() => new Set(dailyLogs.map((l) => l.date)), [dailyLogs]);

  const changeDate = async (next: string) => {
    if (next === date) return;
    if (
      dirty &&
      !(await confirm({
        title: "Discard unsaved entries?",
        description: "You have numbers on this day that haven’t been saved.",
        confirmLabel: "Discard",
        destructive: true,
      }))
    )
      return;
    setDirty(false);
    setDate(next);
  };

  return (
    <Page>
      <PageHeader
        title="Daily Log"
        description="Record deaths, feed and eggs for each flock. Bird counts and feed stock update automatically."
      />
      <DateBar date={date} onChange={changeDate} loggedDates={loggedDates} />
      {/* key = date: a fresh form (pre-filled from saved data) for each day */}
      <DayForm key={date} date={date} onDirtyChange={setDirty} />
    </Page>
  );
}
