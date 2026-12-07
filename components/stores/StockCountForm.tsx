"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, X } from "lucide-react";
import { formatNumber, toDateKey } from "@/lib/format";
import type { InventoryItem, ReconciliationLine } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { EmptyState, Field } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { categoryLabel, parseNum } from "./InventoryDialogs";
import { NetVarianceBadge, VarianceDisplay, signedCurrency } from "./StockBadges";

function qty(n: number) {
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
}

export interface CountSubmission {
  date: string;
  notes: string;
  lines: ReconciliationLine[];
}

/** Physical stock count: enter what is actually on the shelf, see the variance per item as you go. */
export function StockCountForm({
  inventory,
  onCancel,
  onSubmit,
}: {
  inventory: InventoryItem[];
  onCancel: () => void;
  onSubmit: (count: CountSubmission) => void;
}) {
  const [date, setDate] = useState(toDateKey());
  const [category, setCategory] = useState("ALL");
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [lineNotes, setLineNotes] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const categories = useMemo(() => Array.from(new Set(inventory.map((i) => i.category))).sort(), [inventory]);
  const items = useMemo(
    () =>
      inventory
        .filter((i) => category === "ALL" || i.category === category)
        .sort((a, b) => a.category.localeCompare(b.category) || a.item.localeCompare(b.item)),
    [inventory, category]
  );

  const lines = useMemo(
    () =>
      items.map((i) => {
        const physical = parseNum(counts[i.id] ?? "");
        const counted = Number.isFinite(physical) && physical >= 0;
        const variance = counted ? +(physical - i.currentStock).toFixed(2) : 0;
        return { item: i, counted, physical, variance, value: Math.round(variance * i.unitCost) };
      }),
    [items, counts]
  );
  const countedCount = lines.filter((l) => l.counted).length;
  const shortages = lines.filter((l) => l.variance < 0);
  const surpluses = lines.filter((l) => l.variance > 0);
  const shortageValue = shortages.reduce((s, l) => s + l.value, 0);
  const surplusValue = surpluses.reduce((s, l) => s + l.value, 0);
  const net = shortageValue + surplusValue;

  const submit = () => {
    const next: Record<string, string | undefined> = {};
    if (!date) next.date = "Pick the count date";
    for (const l of lines) if (!l.counted) next[l.item.id] = "Enter the physical count (0 if none)";
    for (const l of lines)
      if (l.variance !== 0 && !(lineNotes[l.item.id] ?? "").trim() && !notes.trim())
        next.notes = "Explain the variances, per item or here";
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    onSubmit({
      date,
      notes: notes.trim(),
      lines: lines.map((l) => ({
        itemId: l.item.id,
        itemName: l.item.item,
        category: l.item.category,
        unit: l.item.unit,
        systemStock: l.item.currentStock,
        physicalCount: l.physical,
        variance: l.variance,
        varianceValue: l.value,
        notes: (lineNotes[l.item.id] ?? "").trim(),
      })),
    });
  };

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>New stock count</CardTitle>
            <CardDescription>
              Count what is physically in store and enter it below. Do not copy the system figure.
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Close stock count">
            <X aria-hidden />
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Count date" htmlFor="count-date" required error={errors.date}>
            <Input
              id="count-date"
              type="date"
              value={date}
              max={toDateKey()}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={!!errors.date}
            />
          </Field>
          <Field label="Items to count" htmlFor="count-category">
            <Select
              value={category}
              items={[{ value: "ALL", label: "All items" }, ...categories.map((c) => ({ value: c, label: categoryLabel(c) }))]}
              onValueChange={(v) => v && setCategory(v)}
            >
              <SelectTrigger id="count-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All items</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {categoryLabel(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Nothing to count" description="Add inventory items first." />
        ) : (
          <ul className="divide-y rounded-xl border">
            {lines.map(({ item, counted, variance, value }) => (
              <li
                key={item.id}
                className={cn(
                  "grid gap-3 p-4 sm:grid-cols-[1fr_9rem_10rem] sm:items-start",
                  counted && variance < 0 && "bg-danger-soft/60",
                  counted && variance > 0 && "bg-success-soft/60"
                )}
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{item.item}</p>
                  <p className="tabular text-sm text-muted-foreground">
                    {categoryLabel(item.category)} · system says{" "}
                    <span className="font-medium text-foreground">
                      {qty(item.currentStock)} {item.unit}
                    </span>
                  </p>
                </div>
                <Field label={`Counted (${item.unit})`} htmlFor={`count-${item.id}`} required error={errors[item.id]}>
                  <Input
                    id={`count-${item.id}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={counts[item.id] ?? ""}
                    aria-invalid={!!errors[item.id]}
                    onChange={(e) => {
                      const v = e.target.value;
                      setCounts((c) => ({ ...c, [item.id]: v }));
                      setErrors((er) => ({ ...er, [item.id]: undefined }));
                    }}
                  />
                </Field>
                <div className="flex items-start justify-between gap-3 sm:block sm:pt-6 sm:text-right">
                  <span className="text-xs text-muted-foreground sm:hidden">Variance</span>
                  {counted ? (
                    <VarianceDisplay units={variance} unit={item.unit} value={value} />
                  ) : (
                    <span className="text-sm text-muted-foreground">Not counted</span>
                  )}
                </div>
                {counted && variance !== 0 && (
                  <Field label="Reason" htmlFor={`note-${item.id}`} className="sm:col-span-3">
                    <Input
                      id={`note-${item.id}`}
                      value={lineNotes[item.id] ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        setLineNotes((n) => ({ ...n, [item.id]: v }));
                        setErrors((er) => ({ ...er, notes: undefined }));
                      }}
                      placeholder={variance < 0 ? "e.g. spoilage, theft, unrecorded usage" : "e.g. unrecorded delivery"}
                    />
                  </Field>
                )}
              </li>
            ))}
          </ul>
        )}

        <Field label="Count notes" htmlFor="count-notes" error={errors.notes}>
          <Textarea
            id="count-notes"
            rows={2}
            value={notes}
            aria-invalid={!!errors.notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setErrors((er) => ({ ...er, notes: undefined }));
            }}
            placeholder="Who helped, where items were found, anything unusual"
          />
        </Field>

        <div className="sticky bottom-20 z-10 space-y-3 rounded-xl border bg-card p-4 shadow-md md:bottom-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="tabular text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{countedCount}</span> of {items.length} counted
            </p>
            <NetVarianceBadge value={net} />
          </div>
          {(shortages.length > 0 || surpluses.length > 0) && (
            <dl className="tabular grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-danger-soft p-2 text-danger">
                <dt className="text-xs font-medium">Shortages ({shortages.length})</dt>
                <dd className="font-semibold">{signedCurrency(shortageValue)}</dd>
              </div>
              <div className="rounded-lg bg-success-soft p-2 text-success">
                <dt className="text-xs font-medium">Surpluses ({surpluses.length})</dt>
                <dd className="font-semibold">{signedCurrency(surplusValue)}</dd>
              </div>
            </dl>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={items.length === 0}>
              <ClipboardCheck aria-hidden />
              Complete count
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
