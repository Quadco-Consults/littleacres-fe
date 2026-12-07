"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { History, Pencil, ShieldAlert } from "lucide-react";
import { EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Money, accountHref, useJournalDetail } from "@/components/accounting/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDB } from "@/lib/store";
import { formatDate, formatKobo } from "@/lib/format";
import { ACC } from "@/lib/accounting/chartOfAccounts";
import { isLocked, movements, naturalBalance, sumDebits } from "@/lib/accounting/ledger";
import { runECL, updateAccountingSettings } from "@/lib/accounting/actions";
import { AGE_BUCKET_LABELS, eclRequired, type AgeBucket, type OpenItem } from "@/lib/accounting/valuation";
import type { AccountingSettings } from "@/lib/accounting/types";
import { BUCKETS } from "./AgeingSummary";

type Rates = AccountingSettings["eclRates"];

function RatesDialog({ open, onOpenChange, rates }: { open: boolean; onOpenChange: (o: boolean) => void; rates: Rates }) {
  const [form, setForm] = useState<Record<AgeBucket, string>>(() => ({
    current: String(rates.current),
    d30: String(rates.d30),
    d60: String(rates.d60),
    d90: String(rates.d90),
  }));
  const [errors, setErrors] = useState<Partial<Record<AgeBucket, string>>>({});

  const save = () => {
    const e: typeof errors = {};
    const next = {} as Rates;
    for (const b of BUCKETS) {
      const raw = form[b].trim();
      const v = Number(raw);
      if (raw === "" || !Number.isFinite(v) || v < 0 || v > 100) e[b] = "Enter a rate between 0 and 100";
      else next[b] = v;
    }
    if (!e.d30 && !e.current && next.d30 < next.current) e.d30 = "Usually at least the rate for the younger bucket";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      updateAccountingSettings({ eclRates: next });
      toast.success("Loss rates updated", { description: "Post an ECL adjustment to bring the allowance in line." });
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save rates");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Expected loss rates</DialogTitle>
          <DialogDescription>
            IFRS 9 simplified approach: a lifetime expected credit loss is recognised on all trade receivables, using a provision matrix of
            loss rates by days outstanding.
          </DialogDescription>
        </DialogHeader>
        <form
          id="ecl-rates"
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            save();
          }}
        >
          {BUCKETS.map((b) => (
            <Field key={b} label={`${AGE_BUCKET_LABELS[b]} (%)`} htmlFor={`ecl-${b}`} required error={errors[b]}>
              <Input
                id={`ecl-${b}`}
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.1"
                value={form[b]}
                aria-invalid={!!errors[b]}
                onChange={(ev) => {
                  setForm((f) => ({ ...f, [b]: ev.target.value }));
                  setErrors((x) => ({ ...x, [b]: undefined }));
                }}
              />
            </Field>
          ))}
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Base the rates on the farm’s own history of bad debts for each age band, then adjust for forward-looking information — e.g.
            customers’ cash flow in the lean season, inflation, or a key buyer in difficulty. Review them at least at each reporting date and
            keep a note of how they were set.
          </p>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="ecl-rates">
            Save rates
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EclPanel({ asOf, items }: { asOf: string; items: OpenItem[] }) {
  const ledger = useDB((d) => d.ledger);
  const confirm = useConfirm();
  const journal = useJournalDetail();
  const [ratesOpen, setRatesOpen] = useState(false);
  const [ratesKey, setRatesKey] = useState(0);
  const settings = ledger.accountingSettings;
  const rates = settings.eclRates;

  // Same computation as previewECL(asOf), but reactive to the store.
  const preview = useMemo(() => {
    const req = eclRequired(items, rates);
    const acc = ledger.accounts.find((a) => a.code === ACC.ECL);
    const current = acc ? naturalBalance(acc, movements(ledger.journals, { to: asOf }).get(ACC.ECL)) : 0;
    return { ...req, current, adjustment: req.total - current };
  }, [items, rates, ledger.accounts, ledger.journals, asOf]);

  const history = useMemo(
    () =>
      ledger.journals
        .filter((j) => j.source === "ECL" || (j.source === "REVERSAL" && j.sourceKey?.startsWith("ecl:")))
        .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)),
    [ledger.journals]
  );

  const locked = isLocked(asOf, settings);
  const adj = preview.adjustment;
  const gross = BUCKETS.reduce((t, b) => t + preview.byBucket[b].gross, 0);

  const post = async () => {
    const increase = adj > 0;
    const ok = await confirm({
      title: increase ? "Increase the loss allowance?" : "Release part of the loss allowance?",
      description: (
        <span className="block space-y-2">
          <span className="block">Journal dated {formatDate(asOf)}:</span>
          <span className="tabular block rounded-md border bg-muted/50 p-2 text-xs text-foreground">
            {increase ? (
              <>
                Dr 6600 Impairment loss on trade receivables {formatKobo(adj)}
                <br />
                Cr 1510 Allowance for expected credit losses {formatKobo(adj)}
              </>
            ) : (
              <>
                Dr 1510 Allowance for expected credit losses {formatKobo(-adj)}
                <br />
                Cr 6600 Impairment loss on trade receivables {formatKobo(-adj)}
              </>
            )}
          </span>
          <span className="block">
            The allowance goes from {formatKobo(preview.current)} to {formatKobo(preview.total)}.
          </span>
        </span>
      ),
      confirmLabel: "Post adjustment",
    });
    if (!ok) return;
    try {
      const e = runECL(asOf);
      if (e) toast.success(`ECL adjustment posted · ${e.number}`, { description: `${increase ? "Impairment loss" : "Reversal of impairment"} ${formatKobo(Math.abs(adj))}` });
      else toast.info("The allowance already matches — nothing posted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post the adjustment");
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="ecl-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="ecl-heading" className="text-lg font-semibold text-foreground">
            Expected credit losses
          </h2>
          <p className="text-sm text-muted-foreground">IFRS 9 simplified approach — provision matrix at {formatDate(asOf)}.</p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setRatesKey((k) => k + 1);
            setRatesOpen(true);
          }}
        >
          <Pencil aria-hidden /> Edit loss rates
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Days outstanding</TableHead>
                <TableHead className="text-right">Gross</TableHead>
                <TableHead className="text-right">Loss rate</TableHead>
                <TableHead className="text-right">Allowance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {BUCKETS.map((b) => (
                <TableRow key={b}>
                  <TableCell>{AGE_BUCKET_LABELS[b]}</TableCell>
                  <TableCell>
                    <Money kobo={preview.byBucket[b].gross} dashZero />
                  </TableCell>
                  <TableCell className="tabular text-right">{rates[b]}%</TableCell>
                  <TableCell>
                    <Money kobo={preview.byBucket[b].allowance} dashZero />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="font-semibold">Total</TableCell>
                <TableCell>
                  <Money kobo={gross} className="font-semibold" />
                </TableCell>
                <TableCell className="tabular text-right text-muted-foreground">
                  {gross ? `${((preview.total / gross) * 100).toFixed(1)}%` : "–"}
                </TableCell>
                <TableCell>
                  <Money kobo={preview.total} className="font-semibold" />
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </Card>

        <Card className="gap-3 p-4 sm:p-5">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">
                Allowance in the ledger{" "}
                <Link href={accountHref(ACC.ECL)} className="underline underline-offset-2 hover:text-foreground">
                  1510
                </Link>
              </dt>
              <dd>
                <Money kobo={preview.current} />
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Required by the matrix</dt>
              <dd>
                <Money kobo={preview.total} />
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
              <dt>{adj > 0 ? "Increase needed" : adj < 0 ? "Release available" : "Adjustment"}</dt>
              <dd>
                <Money kobo={Math.abs(adj)} dashZero />
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            {adj > 0
              ? "Dr 6600 Impairment loss on trade receivables / Cr 1510 Allowance for expected credit losses."
              : adj < 0
                ? "Dr 1510 Allowance for expected credit losses / Cr 6600 Impairment loss (reversal)."
                : "The allowance already matches the provision matrix."}
          </p>
          {locked && (
            <p className="rounded-md bg-warning-soft p-2 text-xs text-foreground">
              {formatDate(asOf)} is in a locked period (through {formatDate(settings.lockedThrough ?? "")}). Choose a later “as at” date to post.
            </p>
          )}
          <Button onClick={post} disabled={!adj || locked}>
            <ShieldAlert aria-hidden /> Post ECL adjustment
          </Button>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <History className="size-4 text-muted-foreground" aria-hidden />
          <h3 className="text-sm font-semibold">ECL journals</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState icon={History} title="No ECL adjustments yet" description="Post the first adjustment above at a reporting date." className="py-8" />
        ) : (
          <ul className="divide-y">
            {history.map((j) => {
              const amount = sumDebits(j.lines);
              const increase = j.lines.some((l) => l.account === ACC.ECL && l.credit > 0);
              return (
                <li key={j.id}>
                  <button
                    type="button"
                    onClick={() => journal.open(j.id)}
                    className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-left text-sm hover:bg-muted/50"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-primary underline-offset-2 hover:underline">{j.number}</span>
                      <span className="text-muted-foreground">{formatDate(j.date)}</span>
                      <Badge variant={increase ? "warning" : "success"}>{increase ? "Allowance increased" : "Allowance released"}</Badge>
                      {j.reversedBy && <Badge variant="neutral">Reversed</Badge>}
                      {j.reversalOf && <Badge variant="neutral">Reversal</Badge>}
                    </span>
                    <span className="tabular font-medium">{formatKobo(amount)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <RatesDialog key={ratesKey} open={ratesOpen} onOpenChange={setRatesOpen} rates={rates} />
      {journal.dialog}
    </section>
  );
}
