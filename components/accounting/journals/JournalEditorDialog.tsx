"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/shared/Page";
import { AccountSelect } from "@/components/accounting/shared/AccountSelect";
import { useDB } from "@/lib/store";
import { cn } from "@/lib/utils";
import { formatDate, formatKobo, toDateKey } from "@/lib/format";
import { firstOpenDate, isLocked, toKobo } from "@/lib/accounting/ledger";
import { checkJournal, postJournal } from "@/lib/accounting/actions";
import type { EntryDraft } from "@/lib/accounting/ledger";

interface LineForm {
  key: number;
  account: string;
  memo: string;
  debit: string;
  credit: string;
}

interface Template {
  label: string;
  memo: string;
  debit: string[];
  credit: string[];
}

const TEMPLATES: Template[] = [
  { label: "Salaries", memo: "Salaries and wages for the month", debit: ["6100"], credit: ["1720", "2210", "2220"] },
  { label: "Diesel & power", memo: "Diesel and power", debit: ["6200"], credit: ["1710"] },
  { label: "Loan repayment", memo: "Loan repayment — principal and interest", debit: ["2500", "7100"], credit: ["1720"] },
  { label: "Owner drawings", memo: "Owner drawings", debit: ["3300"], credit: ["1720"] },
  { label: "Bank charges", memo: "Bank charges", debit: ["6700"], credit: ["1720"] },
  { label: "Capital introduced", memo: "Capital introduced by the owner", debit: ["1720"], credit: ["3100"] },
];

let lineKey = 0;
const blank = (account = ""): LineForm => ({ key: ++lineKey, account, memo: "", debit: "", credit: "" });

const naira = (s: string) => {
  const n = Number(s);
  return s.trim() && Number.isFinite(n) && n > 0 ? toKobo(n) : 0;
};

/** New manual journal: balanced lines, templates for common farm entries, posted via postJournal. */
export function JournalEditorDialog({
  open,
  onOpenChange,
  onPosted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPosted?: (id: string) => void;
}) {
  const accounts = useDB((d) => d.ledger.accounts);
  const settings = useDB((d) => d.ledger.accountingSettings);
  const openFrom = firstOpenDate(settings);
  const today = toDateKey();

  const [date, setDate] = useState(() => (isLocked(today, settings) ? openFrom : today));
  const [memo, setMemo] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<LineForm[]>(() => [blank(), blank()]);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const totals = useMemo(() => {
    const dr = lines.reduce((t, l) => t + naira(l.debit), 0);
    const cr = lines.reduce((t, l) => t + naira(l.credit), 0);
    return { dr, cr, diff: dr - cr };
  }, [lines]);

  const draft = (): EntryDraft => ({
    date,
    memo,
    reference: reference.trim() || undefined,
    source: "MANUAL",
    lines: lines.map((l) => ({ account: l.account, debit: naira(l.debit), credit: naira(l.credit), memo: l.memo.trim() || undefined })),
  });

  // Re-validate live once the user has tried to post.
  const liveErrors = submitted ? checkJournal(draft()) : errors;
  const lineErrors = new Map<number, string[]>();
  const generalErrors: string[] = [];
  for (const e of liveErrors) {
    const m = /^Line (\d+): (.*)$/.exec(e);
    if (m) {
      const i = Number(m[1]) - 1;
      lineErrors.set(i, [...(lineErrors.get(i) ?? []), m[2]!]);
    } else generalErrors.push(e);
  }
  const dateLocked = isLocked(date, settings);
  const dateError = dateLocked
    ? `This period is locked through ${formatDate(settings.lockedThrough!)}. Use ${formatDate(openFrom)} or later.`
    : submitted && !date
      ? "Choose a date."
      : undefined;
  const memoError = submitted && !memo.trim() ? "Add a description." : undefined;
  const otherErrors = generalErrors.filter((e) => !e.startsWith("The period up to") && e !== "Add a description." && e !== "Enter a valid date.");

  const setLine = (i: number, patch: Partial<LineForm>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const applyTemplate = (t: Template) => {
    setMemo(t.memo);
    setLines([...t.debit.map((a) => blank(a)), ...t.credit.map((a) => blank(a))]);
    setErrors([]);
    setSubmitted(false);
  };

  const balanceLine = (i: number) => {
    const others = lines.filter((_, j) => j !== i);
    const net = others.reduce((t, x) => t + naira(x.debit) - naira(x.credit), 0);
    if (net === 0) return;
    setLine(i, net < 0 ? { debit: String(-net / 100), credit: "" } : { credit: String(net / 100), debit: "" });
  };

  const submit = () => {
    setSubmitted(true);
    const d = draft();
    const errs = checkJournal(d);
    setErrors(errs);
    if (errs.length) return;
    try {
      const posted = postJournal(d);
      toast.success(`Journal ${posted.number} posted`, {
        description: `${formatKobo(totals.dr)} · ${posted.memo}`,
        action: onPosted ? { label: "View", onClick: () => onPosted(posted.id) } : undefined,
      });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn’t post the journal.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>New journal</DialogTitle>
          <DialogDescription>
            Post an entry that no operational record covers — salaries, loans, owner transactions, bank charges. Debits must equal
            credits. Posted journals can’t be edited; correct them by reversal.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Start from a template</p>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <Button key={t.label} type="button" variant="outline" size="sm" onClick={() => applyTemplate(t)}>
                {t.label}
              </Button>
            ))}
          </div>
        </div>

        <form
          id="journal-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)_12rem]">
            <Field
              label="Date"
              htmlFor="je-date"
              required
              error={dateError}
              hint={settings.lockedThrough ? `Open from ${formatDate(openFrom)}` : undefined}
            >
              <Input
                id="je-date"
                type="date"
                min={settings.lockedThrough ? openFrom : undefined}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={!!dateError}
              />
            </Field>
            <Field label="Description" htmlFor="je-memo" required error={memoError}>
              <Input id="je-memo" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="November salaries" aria-invalid={!!memoError} />
            </Field>
            <Field label="Reference" htmlFor="je-ref" hint="Voucher, cheque or transfer no.">
              <Input id="je-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PV-0042" />
            </Field>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Lines</legend>
            <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_8.5rem_8.5rem_2.75rem] gap-2 px-1 text-xs font-medium text-muted-foreground md:grid">
              <span>Account</span>
              <span>Line memo</span>
              <span className="text-right">Debit (₦)</span>
              <span className="text-right">Credit (₦)</span>
              <span className="sr-only">Remove</span>
            </div>
            <ul className="space-y-2">
              {lines.map((l, i) => {
                const errs = lineErrors.get(i);
                return (
                  <li key={l.key} className="rounded-lg border p-3 md:border-0 md:p-1">
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_8.5rem_8.5rem_2.75rem] md:items-start">
                      <div className="col-span-2 md:col-span-1">
                        <span className="mb-1 block text-xs text-muted-foreground md:hidden">Account {i + 1}</span>
                        <AccountSelect accounts={accounts} value={l.account} onChange={(v) => setLine(i, { account: v })} invalid={!!errs} />
                      </div>
                      <Input
                        className="col-span-2 md:col-span-1"
                        aria-label={`Line ${i + 1} memo`}
                        placeholder="Line memo (optional)"
                        value={l.memo}
                        onChange={(e) => setLine(i, { memo: e.target.value })}
                      />
                      <Input
                        className="tabular text-right"
                        aria-label={`Line ${i + 1} debit`}
                        placeholder="Debit"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={l.debit}
                        onChange={(e) => setLine(i, { debit: e.target.value, credit: e.target.value ? "" : l.credit })}
                        onDoubleClick={() => !l.debit && !l.credit && balanceLine(i)}
                      />
                      <Input
                        className="tabular text-right"
                        aria-label={`Line ${i + 1} credit`}
                        placeholder="Credit"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={l.credit}
                        onChange={(e) => setLine(i, { credit: e.target.value, debit: e.target.value ? "" : l.debit })}
                        onDoubleClick={() => !l.debit && !l.credit && balanceLine(i)}
                      />
                      <div className="col-span-2 flex justify-end gap-2 md:col-span-1">
                        {totals.diff !== 0 && !l.debit && !l.credit && (
                          <Button type="button" variant="ghost" size="sm" className="md:hidden" onClick={() => balanceLine(i)}>
                            Balance here
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove line ${i + 1}`}
                          disabled={lines.length <= 2}
                          onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </div>
                    {errs && (
                      <p role="alert" className="mt-1 px-1 text-xs font-medium text-danger">
                        Line {i + 1}: {errs.join(" ")}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setLines((ls) => [...ls, blank()])}>
                <Plus aria-hidden /> Add line
              </Button>
              <span className="hidden text-xs text-muted-foreground md:inline">Tip: double-click an empty amount to balance the entry on that line.</span>
            </div>
          </fieldset>

          <div
            className={cn(
              "grid grid-cols-2 gap-2 rounded-lg border p-3 text-sm md:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.75rem]",
              totals.diff === 0 && totals.dr > 0 ? "border-success/40 bg-success-soft/50" : totals.diff !== 0 ? "border-warning/50 bg-warning-soft/50" : ""
            )}
            aria-live="polite"
          >
            <p className="col-span-2 font-medium md:col-span-1">
              {totals.diff === 0
                ? totals.dr > 0
                  ? "Balanced"
                  : "Enter amounts"
                : `Out of balance by ${formatKobo(Math.abs(totals.diff))} (${totals.diff > 0 ? "more debits" : "more credits"})`}
            </p>
            <p className="tabular text-right">
              <span className="text-xs text-muted-foreground md:hidden">Debits </span>
              <span className="font-semibold">{formatKobo(totals.dr)}</span>
            </p>
            <p className="tabular text-right">
              <span className="text-xs text-muted-foreground md:hidden">Credits </span>
              <span className="font-semibold">{formatKobo(totals.cr)}</span>
            </p>
          </div>

          {otherErrors.length > 0 && (
            <ul role="alert" className="space-y-1 rounded-lg bg-danger-soft p-3 text-sm text-danger">
              {otherErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="journal-form" disabled={dateLocked}>
            Post journal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
