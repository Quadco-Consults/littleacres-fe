"use client";

import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { syncAccounts } from "@/lib/accounting/actions";
import { formatKobo } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ReconRow {
  label: string;
  /** kobo, from the register / open items */
  subledger: number;
  /** kobo, natural balance in the ledger */
  ledger: number;
  /** e.g. "1500 Trade receivables" */
  ledgerLabel: string;
  ledgerHref: string;
}

export function runSync() {
  try {
    const r = syncAccounts();
    if (r.posted || r.reversed) toast.success("Books synced", { description: `${r.posted} posted · ${r.reversed} reversed` });
    else toast.success("Books already up to date");
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Sync failed");
  }
}

export function Reconciliation({
  title,
  subledgerLabel,
  rows,
  causes,
}: {
  title: string;
  subledgerLabel: string;
  rows: ReconRow[];
  /** Likely reasons for a difference, shown only when one exists. */
  causes: React.ReactNode[];
}) {
  const differs = rows.some((r) => r.ledger !== r.subledger);
  return (
    <Card className="gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {differs ? (
            <AlertTriangle className="size-4 text-warning" aria-hidden />
          ) : (
            <CheckCircle2 className="size-4 text-success" aria-hidden />
          )}
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <span className={cn("text-xs font-medium", differs ? "text-warning" : "text-success")}>
            {differs ? "Difference found" : "Agrees to the ledger"}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={runSync}>
          <RefreshCw aria-hidden /> Sync now
        </Button>
      </div>

      <div className="space-y-3">
        {rows.map((r) => {
          const diff = r.ledger - r.subledger;
          return (
            <dl key={r.label} className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
              {rows.length > 1 && <p className="col-span-2 font-medium text-foreground sm:col-span-4">{r.label}</p>}
              <div>
                <dt className="text-xs text-muted-foreground">{subledgerLabel}</dt>
                <dd className="tabular font-medium">{formatKobo(r.subledger)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Ledger{" "}
                  <Link href={r.ledgerHref} className="underline underline-offset-2 hover:text-foreground">
                    {r.ledgerLabel}
                  </Link>
                </dt>
                <dd className="tabular font-medium">{formatKobo(r.ledger)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Difference (ledger − {subledgerLabel.toLowerCase()})</dt>
                <dd className={cn("tabular font-semibold", diff ? "text-warning" : "text-success")}>
                  {diff ? formatKobo(diff) : "Nil"}
                </dd>
              </div>
            </dl>
          );
        })}
      </div>

      {differs && (
        <div className="rounded-lg bg-warning-soft p-3 text-sm text-foreground">
          <p className="font-medium">Likely causes</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
            {causes.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
