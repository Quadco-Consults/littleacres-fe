"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronDown, History, Info, Pencil, Scale } from "lucide-react";
import { EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Money, accountHref, useJournalDetail } from "@/components/accounting/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDB, useDB } from "@/lib/store";
import { formatCurrency, formatDate, formatKobo, formatNumber, toDateKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isLocked } from "@/lib/accounting/ledger";
import { runFairValue, updateAccountingSettings } from "@/lib/accounting/actions";
import { BIO_ACCOUNTS, BIO_GROUP_LABELS, bioCarrying, biologicalCounts, fairValueEntry, valuationLines } from "@/lib/accounting/valuation";
import type { AccountingSettings, BioGroup } from "@/lib/accounting/types";

const GROUPS = Object.keys(BIO_GROUP_LABELS) as BioGroup[];

function FairValueDialog({ open, onOpenChange, settings }: { open: boolean; onOpenChange: (o: boolean) => void; settings: AccountingSettings }) {
  const [values, setValues] = useState<Record<BioGroup, string>>(
    () => Object.fromEntries(GROUPS.map((g) => [g, String(settings.fairValues[g] ?? 0)])) as Record<BioGroup, string>
  );
  const [cts, setCts] = useState(String(settings.costToSellPercent));
  const [errors, setErrors] = useState<Partial<Record<BioGroup | "cts", string>>>({});

  const save = () => {
    const e: typeof errors = {};
    const fairValues = { ...settings.fairValues };
    for (const g of GROUPS) {
      const v = Number(values[g]);
      if (values[g].trim() === "" || !Number.isFinite(v) || v < 0) e[g] = "Enter a price in naira (0 or more)";
      else fairValues[g] = v;
    }
    const c = Number(cts);
    if (cts.trim() === "" || !Number.isFinite(c) || c < 0 || c >= 100) e.cts = "Enter a percentage from 0 to below 100";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      updateAccountingSettings({ fairValues, costToSellPercent: c });
      toast.success("Fair value inputs saved", { description: "Post a remeasurement to update the books." });
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Fair value inputs</DialogTitle>
          <DialogDescription>
            Price per head in an orderly sale in the principal market, before costs to sell. These are Level 2 inputs (IFRS 13): observable local
            market prices — e.g. recent prices at Kuje or Gwagwalada markets, quotes from buyers, or the farm’s own recent sales. Note the source and
            date of each price in your working papers.
          </DialogDescription>
        </DialogHeader>
        <form
          id="fv-form"
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            save();
          }}
        >
          {GROUPS.map((g) => (
            <Field key={g} label={`${BIO_GROUP_LABELS[g]} (₦ per head)`} htmlFor={`fv-${g}`} required error={errors[g]}>
              <Input
                id={`fv-${g}`}
                type="number"
                inputMode="decimal"
                min={0}
                step="1"
                value={values[g]}
                aria-invalid={!!errors[g]}
                onChange={(ev) => {
                  setValues((v) => ({ ...v, [g]: ev.target.value }));
                  setErrors((x) => ({ ...x, [g]: undefined }));
                }}
              />
            </Field>
          ))}
          <Field
            label="Costs to sell (%)"
            htmlFor="fv-cts"
            required
            error={errors.cts}
            hint="Transport to market, levies, commission — as a % of fair value."
            className="sm:col-span-2"
          >
            <Input
              id="fv-cts"
              type="number"
              inputMode="decimal"
              min={0}
              max={99}
              step="0.5"
              value={cts}
              aria-invalid={!!errors.cts}
              onChange={(ev) => {
                setCts(ev.target.value);
                setErrors((x) => ({ ...x, cts: undefined }));
              }}
            />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="fv-form">
            Save inputs
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BiologicalAssets() {
  const batches = useDB((d) => d.batches);
  const livestock = useDB((d) => d.livestock);
  const farmSettings = useDB((d) => d.settings);
  const ledger = useDB((d) => d.ledger);
  const confirm = useConfirm();
  const journal = useJournalDetail();
  const [dateInput, setDateInput] = useState(toDateKey());
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateInput) ? dateInput : toDateKey();
  const [fvDialog, setFvDialog] = useState({ open: false, key: 0 });
  const [expanded, setExpanded] = useState<string | null>(null);
  const settings = ledger.accountingSettings;
  const names = useMemo(() => new Map(ledger.accounts.map((a) => [a.code, a.name])), [ledger.accounts]);

  // Same computation as previewFairValue(date), reactive to the store.
  const preview = useMemo(() => {
    const lines = valuationLines(biologicalCounts({ batches, livestock, settings: farmSettings }, date), ledger);
    const carrying = bioCarrying(ledger, date);
    return { lines, carrying, ...fairValueEntry(lines, carrying, date) };
  }, [batches, livestock, farmSettings, ledger, date]);

  const target = useMemo(() => {
    const t: Record<string, number> = {};
    for (const l of preview.lines) t[l.account] = (t[l.account] ?? 0) + l.value;
    return t;
  }, [preview.lines]);

  const totalValue = preview.lines.reduce((t, l) => t + l.value, 0);
  const totalHeads = preview.lines.reduce((t, l) => t + l.quantity, 0);
  const locked = isLocked(date, settings);

  const history = useMemo(
    () => [...ledger.bioValuations].sort((a, b) => b.date.localeCompare(a.date) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [ledger.bioValuations]
  );
  const journalsById = useMemo(() => new Map(ledger.journals.map((j) => [j.id, j])), [ledger.journals]);

  const post = async () => {
    const gain = preview.gain;
    const ok = await confirm({
      title: "Post the remeasurement?",
      confirmLabel: "Post remeasurement",
      description: (
        <span className="block space-y-2">
          <span className="block">
            Biological assets at {formatDate(date)}: {formatKobo(totalValue)} fair value less costs to sell.
          </span>
          {preview.draft.lines.length ? (
            <span className="tabular block rounded-md border bg-muted/50 p-2 text-xs text-foreground">
              {preview.draft.lines.map((l, i) => (
                <span key={i} className="block">
                  {l.debit ? "Dr" : "Cr"} {l.account} {names.get(l.account)} {formatKobo(l.debit || l.credit)}
                </span>
              ))}
            </span>
          ) : (
            <span className="block">The books already agree — the valuation is recorded with no journal.</span>
          )}
          <span className="block font-medium">
            {gain >= 0 ? "Gain" : "Loss"} to profit or loss: {formatKobo(Math.abs(gain))}
          </span>
        </span>
      ),
    });
    if (!ok) return;
    try {
      const v = runFairValue(date);
      const j = v.entryId ? getDB().ledger.journals.find((x) => x.id === v.entryId) : undefined;
      toast.success(v.gainOrLoss >= 0 ? `Fair value gain ${formatKobo(v.gainOrLoss)}` : `Fair value loss ${formatKobo(-v.gainOrLoss)}`, {
        description: v.entryId ? `Remeasurement posted${j ? ` · ${j.number}` : ""}` : "Valuation recorded; no change to the books.",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post the remeasurement");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Measurement date" htmlFor="fv-date" className="min-w-44">
          <Input id="fv-date" type="date" value={dateInput} max={toDateKey()} onChange={(e) => setDateInput(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setFvDialog((s) => ({ open: true, key: s.key + 1 }))}>
            <Pencil aria-hidden /> Fair value inputs
          </Button>
          <Button onClick={post} disabled={locked}>
            <Scale aria-hidden /> Post remeasurement
          </Button>
        </div>
      </div>
      {locked && (
        <p className="rounded-lg bg-warning-soft p-3 text-sm text-foreground">
          {formatDate(date)} is in a locked period (through {formatDate(settings.lockedThrough ?? "")}). Choose a later date to post.
        </p>
      )}

      <div className="space-y-2 md:hidden">
        {preview.lines.map((l) => (
          <div key={l.group} className="rounded-xl border bg-card p-3 shadow-xs">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium text-foreground">{l.label}</p>
              <span className="tabular font-semibold">{formatKobo(l.value)}</span>
            </div>
            <p className="tabular mt-1 text-xs text-muted-foreground">
              {formatNumber(l.quantity)} head × {formatCurrency(l.fairValuePerHead)} less {l.costToSellPercent}% · {l.account}
            </p>
          </div>
        ))}
        <div className="flex justify-between rounded-xl border bg-muted/50 px-3 py-2.5 text-sm font-semibold">
          <span>Total · {formatNumber(totalHeads)} head</span>
          <span className="tabular">{formatKobo(totalValue)}</span>
        </div>
      </div>

      <Card className="hidden py-0 md:flex">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Group</TableHead>
              <TableHead className="text-right">Head count</TableHead>
              <TableHead className="text-right">Fair value / head</TableHead>
              <TableHead className="text-right">Costs to sell</TableHead>
              <TableHead className="text-right">FV less costs to sell</TableHead>
              <TableHead className="hidden lg:table-cell">Account</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.lines.map((l) => (
              <TableRow key={l.group}>
                <TableCell className="font-medium">{l.label}</TableCell>
                <TableCell className="tabular text-right">{formatNumber(l.quantity)}</TableCell>
                <TableCell className="tabular text-right">{formatCurrency(l.fairValuePerHead)}</TableCell>
                <TableCell className="tabular text-right text-muted-foreground">{l.costToSellPercent}%</TableCell>
                <TableCell>
                  <Money kobo={l.value} dashZero />
                </TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">
                  <Link href={accountHref(l.account)} className="hover:text-foreground hover:underline">
                    {l.account}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell className="tabular text-right font-semibold">{formatNumber(totalHeads)}</TableCell>
              <TableCell colSpan={2} />
              <TableCell>
                <Money kobo={totalValue} className="font-semibold" />
              </TableCell>
              <TableCell className="hidden lg:table-cell" />
            </TableRow>
          </TableFooter>
        </Table>
      </Card>

      <Card className="gap-3 p-4 sm:p-5">
        <h3 className="text-sm font-semibold">Effect on the books at {formatDate(date)}</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-3 text-left font-medium">Account</th>
                <th className="px-3 py-2 text-right font-medium">Carrying before</th>
                <th className="px-3 py-2 text-right font-medium">After</th>
                <th className="py-2 pl-3 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {BIO_ACCOUNTS.map((code) => {
                const before = preview.carrying[code] ?? 0;
                const after = target[code] ?? 0;
                return (
                  <tr key={code} className="border-b">
                    <td className="py-2 pr-3">
                      <Link href={accountHref(code)} className="hover:underline">
                        {code} <span className="text-muted-foreground">{names.get(code)}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <Money kobo={before} />
                    </td>
                    <td className="px-3 py-2">
                      <Money kobo={after} />
                    </td>
                    <td className="py-2 pl-3">
                      <Money kobo={after - before} dashZero tone="auto" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <td className="py-2 pr-3">Gain/(loss) to profit or loss (4500)</td>
                <td />
                <td />
                <td className="py-2 pl-3">
                  <Money kobo={preview.gain} dashZero tone="auto" />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Card className="gap-2 bg-muted/40 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Info className="size-4 text-info" aria-hidden />
          <h3 className="text-sm font-semibold">Why the value of the flock changes (IAS 41)</h3>
        </div>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            Living animals and birds are not carried at what they cost. At each reporting date they are valued at what they would fetch in the market
            today, less the costs of getting them sold — “fair value less costs to sell”.
          </p>
          <p>
            So the value moves for three reasons: <span className="text-foreground">mortality</span> (fewer birds, lower value),{" "}
            <span className="text-foreground">growth and maturity</span> (pullets coming into lay, calves growing — worth more per head) and{" "}
            <span className="text-foreground">market prices</span> (a rise or fall in local prices). The net change goes straight to profit or loss as
            a gain or loss on biological assets; feed and vet costs are expensed as they are incurred.
          </p>
        </div>
      </Card>

      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <History className="size-4 text-muted-foreground" aria-hidden />
          <h3 className="text-sm font-semibold">Measurement history</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState icon={History} title="No measurements yet" description="Post a remeasurement at each month or year end." className="py-8" />
        ) : (
          <ul className="divide-y">
            {history.map((v) => {
              const total = v.lines.reduce((t, l) => t + l.value, 0);
              const entry = v.entryId ? journalsById.get(v.entryId) : undefined;
              const open = expanded === v.id;
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpanded(open ? null : v.id)}
                    className="flex min-h-11 w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-left text-sm hover:bg-muted/50"
                  >
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
                    <span className="font-medium">{formatDate(v.date)}</span>
                    <span className="tabular text-muted-foreground">{formatKobo(total)}</span>
                    <span className={cn("tabular font-medium", v.gainOrLoss < 0 ? "text-danger" : v.gainOrLoss > 0 ? "text-success" : "text-muted-foreground")}>
                      {v.gainOrLoss === 0 ? "No change" : `${v.gainOrLoss > 0 ? "Gain" : "Loss"} ${formatKobo(Math.abs(v.gainOrLoss))}`}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">by {v.createdBy}</span>
                  </button>
                  {open && (
                    <div className="space-y-2 bg-muted/30 px-4 pt-1 pb-3">
                      <table className="w-full text-xs">
                        <tbody>
                          {v.lines
                            .filter((l) => l.quantity > 0 || l.value)
                            .map((l) => (
                              <tr key={l.group} className="border-b last:border-0">
                                <td className="py-1.5 pr-2">{l.label}</td>
                                <td className="tabular py-1.5 pr-2 text-right">{formatNumber(l.quantity)} × {formatCurrency(l.fairValuePerHead)}</td>
                                <td className="py-1.5">
                                  <Money kobo={l.value} />
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      {entry ? (
                        <Button variant="outline" size="sm" onClick={() => journal.open(entry.id)}>
                          View journal {entry.number}
                        </Button>
                      ) : (
                        <p className="text-xs text-muted-foreground">No journal — the books already agreed.</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <FairValueDialog key={fvDialog.key} open={fvDialog.open} onOpenChange={(open) => setFvDialog((s) => ({ ...s, open }))} settings={settings} />
      {journal.dialog}
    </div>
  );
}
