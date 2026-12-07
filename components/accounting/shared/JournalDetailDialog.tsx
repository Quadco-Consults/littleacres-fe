"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowUpRight, Lock, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useDB } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { firstOpenDate, isLocked, sumCredits, sumDebits } from "@/lib/accounting/ledger";
import { reverseJournal } from "@/lib/accounting/actions";
import type { JournalEntry } from "@/lib/accounting/types";
import { Money } from "./Money";
import { SourceBadge } from "./SourceBadge";
import { accountHref, canReverseByHand, sourceLink } from "./sourceLink";

/**
 * Journal detail: header, lines (linked to account ledgers), source record,
 * reversal links and — for manual, fair-value and ECL entries — a Reverse action.
 *
 * Controlled by id: `journalId = null` closes it; following a reversal link
 * calls `onJournalChange(otherId)`. Easiest via `useJournalDetail()`.
 */
export function JournalDetailDialog({
  journalId,
  onJournalChange,
}: {
  journalId: string | null;
  onJournalChange: (id: string | null) => void;
}) {
  const journals = useDB((d) => d.ledger.journals);
  const accounts = useDB((d) => d.ledger.accounts);
  const settings = useDB((d) => d.ledger.accountingSettings);
  const role = useDB((d) => d.session?.role);
  const canWrite = role === "OWNER" || role === "ACCOUNTANT";
  const confirm = useConfirm();

  // Keep the last entry on screen during the close animation.
  const [shownId, setShownId] = useState(journalId);
  if (journalId && journalId !== shownId) setShownId(journalId);

  const byId = useMemo(() => new Map(journals.map((j) => [j.id, j])), [journals]);
  const names = useMemo(() => new Map(accounts.map((a) => [a.code, a.name])), [accounts]);
  const entry = shownId ? byId.get(shownId) : undefined;

  const [reversing, setReversing] = useState(false);
  const [reason, setReason] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; date?: string }>({});

  const resetReverse = () => {
    setReversing(false);
    setReason("");
    setDate("");
    setErrors({});
  };

  const close = () => {
    resetReverse();
    onJournalChange(null);
  };

  const go = (id: string) => {
    resetReverse();
    onJournalChange(id);
  };

  const reversedBy = entry?.reversedBy ? byId.get(entry.reversedBy) : undefined;
  const reversalOf = entry?.reversalOf ? byId.get(entry.reversalOf) : undefined;
  const link = sourceLink(entry?.sourceKey);
  const reversible = entry ? canReverseByHand(entry) : false;
  const openFrom = firstOpenDate(settings);

  const doReverse = async (e: JournalEntry) => {
    const errs: typeof errors = {};
    if (!reason.trim()) errs.reason = "Say why it is being reversed — it is kept in the audit trail.";
    if (date && isLocked(date, settings)) errs.date = `That period is locked. Use ${formatDate(openFrom)} or later.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const effective = date || (isLocked(e.date, settings) ? openFrom : e.date);
    const ok = await confirm({
      title: `Reverse ${e.number}?`,
      description: (
        <>
          A new journal dated {formatDate(effective)} will post the opposite of every line, so the two net to zero. The
          original stays in the ledger for the audit trail. This can’t be undone — to correct it again, post a new journal.
        </>
      ),
      confirmLabel: "Reverse entry",
      destructive: true,
    });
    if (!ok) return;
    try {
      const r = reverseJournal(e.id, reason.trim(), date || undefined);
      toast.success(`${e.number} reversed`, { description: `Reversing entry ${r.number} posted.` });
      go(r.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn’t reverse the entry.");
    }
  };

  const dr = entry ? sumDebits(entry.lines) : 0;
  const cr = entry ? sumCredits(entry.lines) : 0;

  return (
    <Dialog open={!!journalId} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-3xl">
        {!entry ? (
          <DialogHeader>
            <DialogTitle>Journal not found</DialogTitle>
            <DialogDescription>It may have been removed when demo data was reset.</DialogDescription>
          </DialogHeader>
        ) : (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <DialogTitle className="pr-0">{entry.number}</DialogTitle>
                <SourceBadge source={entry.source} />
                {entry.reversedBy && <Badge variant="warning">Reversed</Badge>}
                {entry.reversalOf && <Badge variant="info">Reversal</Badge>}
                {isLocked(entry.date, settings) && (
                  <Badge variant="neutral">
                    <Lock aria-hidden /> Locked period
                  </Badge>
                )}
              </div>
              <DialogDescription className="text-foreground">{entry.memo}</DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border bg-muted/30 p-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">Date</dt>
                <dd className="font-medium">{formatDate(entry.date)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Reference</dt>
                <dd className="font-medium break-words">{entry.reference || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Posted by</dt>
                <dd className="font-medium">{entry.createdBy}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Posted at</dt>
                <dd className="font-medium">{format(new Date(entry.createdAt), "dd-MMM-yyyy HH:mm")}</dd>
              </div>
            </dl>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-2 font-medium">Account</th>
                    <th className="px-3 py-2 text-right font-medium">Debit</th>
                    <th className="px-3 py-2 text-right font-medium">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.lines.map((l, i) => (
                    <tr key={i} className="border-b align-top last:border-0">
                      <td className="px-3 py-2">
                        <Link
                          href={accountHref(l.account)}
                          onClick={close}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          <span className="tabular text-muted-foreground">{l.account}</span> {names.get(l.account) ?? "Unknown account"}
                        </Link>
                        {l.memo && <p className="text-xs text-muted-foreground">{l.memo}</p>}
                      </td>
                      <td className="px-3 py-2">{l.debit ? <Money kobo={l.debit} /> : null}</td>
                      <td className="px-3 py-2">{l.credit ? <Money kobo={l.credit} /> : null}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 font-semibold">
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2">
                      <Money kobo={dr} />
                    </td>
                    <td className="px-3 py-2">
                      <Money kobo={cr} />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="space-y-2 text-sm">
              {link && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-muted-foreground">Source:</span>
                  <Link href={link.href} onClick={close} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {link.label} <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{entry.sourceKey}</code>
                </p>
              )}
              {!link && entry.sourceKey && (
                <p className="text-muted-foreground">
                  Source key: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{entry.sourceKey}</code>
                </p>
              )}
              {reversedBy && (
                <p>
                  <span className="text-muted-foreground">Reversed by </span>
                  <button type="button" className="font-medium text-primary hover:underline" onClick={() => go(reversedBy.id)}>
                    {reversedBy.number}
                  </button>
                  <span className="text-muted-foreground"> on {formatDate(reversedBy.date)}</span>
                </p>
              )}
              {reversalOf && (
                <p>
                  <span className="text-muted-foreground">Reverses </span>
                  <button type="button" className="font-medium text-primary hover:underline" onClick={() => go(reversalOf.id)}>
                    {reversalOf.number}
                  </button>
                  <span className="text-muted-foreground"> — {reversalOf.memo}</span>
                </p>
              )}
              {!reversible && !entry.reversedBy && !entry.reversalOf && entry.source !== "MANUAL" && (
                <p className="text-xs text-muted-foreground">
                  Posted automatically. To change it, edit or delete the source record — the ledger reverses and reposts on the next sync.
                </p>
              )}
            </div>

            {reversing && (
              <div className="space-y-3 rounded-lg border border-warning/40 bg-warning-soft/40 p-3">
                <p className="text-sm font-medium">Reverse this entry</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Reason" htmlFor="rev-reason" required error={errors.reason}>
                    <Input
                      id="rev-reason"
                      value={reason}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setErrors((x) => ({ ...x, reason: undefined }));
                      }}
                      placeholder="Posted to the wrong account"
                      aria-invalid={!!errors.reason}
                    />
                  </Field>
                  <Field
                    label="Reversal date"
                    htmlFor="rev-date"
                    error={errors.date}
                    hint={`Leave blank to use the original date${settings.lockedThrough ? ` (or ${formatDate(openFrom)} if locked)` : ""}.`}
                  >
                    <Input
                      id="rev-date"
                      type="date"
                      min={settings.lockedThrough ? openFrom : undefined}
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        setErrors((x) => ({ ...x, date: undefined }));
                      }}
                      aria-invalid={!!errors.date}
                    />
                  </Field>
                </div>
              </div>
            )}

            <DialogFooter>
              {reversing ? (
                <>
                  <Button variant="outline" onClick={resetReverse}>
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={() => doReverse(entry)}>
                    <Undo2 aria-hidden /> Reverse entry
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={close}>
                    Close
                  </Button>
                  {canWrite && reversible && (
                    <Button variant="outline" onClick={() => setReversing(true)}>
                      <Undo2 aria-hidden /> Reverse…
                    </Button>
                  )}
                </>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Convenience hook:
 *   const journal = useJournalDetail();
 *   <button onClick={() => journal.open(entry.id)}>…</button>
 *   {journal.dialog}
 */
export function useJournalDetail() {
  const [id, setId] = useState<string | null>(null);
  return {
    open: setId,
    dialog: <JournalDetailDialog journalId={id} onJournalChange={setId} />,
  };
}
