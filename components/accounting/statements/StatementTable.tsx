"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatKobo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Row, StatementModel } from "./model";

interface Props {
  model: StatementModel;
  entityName: string;
  expanded: Set<string>;
  onToggle: (id: string) => void;
}

const amount = (v: number | null) => (v === null ? "" : formatKobo(v, { dashZero: true, symbol: false }));

/** Sticky first column needs an opaque background matching its row. */
const STICKY = "sticky left-0 z-10 bg-card print:static";

export function StatementTable({ model, entityName, expanded, onToggle }: Props) {
  const cols = model.columns.length;
  return (
    <article
      aria-labelledby="statement-title"
      className="rounded-xl border bg-card text-card-foreground shadow-xs print:rounded-none print:border-0 print:bg-white print:text-black print:shadow-none"
    >
      <header className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6 print:border-black print:px-0">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase print:text-black">{entityName}</p>
          <h2 id="statement-title" className="text-lg font-semibold text-foreground sm:text-xl print:text-black">
            {model.title}
          </h2>
          <p className="text-sm text-muted-foreground print:text-black">
            {model.wording.charAt(0).toUpperCase() + model.wording.slice(1)}
          </p>
          <p className="text-xs text-muted-foreground print:text-black">All amounts in Nigerian Naira (₦)</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {model.checks
            .filter((c) => c.ok)
            .map((c) => (
              <Badge key={c.okLabel} variant="success">
                <CheckCircle2 aria-hidden />
                {c.okLabel}
              </Badge>
            ))}
        </div>
      </header>

      {model.checks
        .filter((c) => !c.ok)
        .map((c) => (
          <div
            key={c.failTitle}
            role="alert"
            className="mx-4 mt-4 flex gap-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger sm:mx-6 print:mx-0 print:border-black print:bg-white print:text-black"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{c.failTitle}</p>
              <p>{c.failDetail}</p>
            </div>
          </div>
        ))}

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[22rem] border-collapse text-sm print:text-[11px]">
          <thead>
            <tr className="border-b print:border-black">
              <th scope="col" className={cn(STICKY, "px-4 py-2 text-left font-medium text-muted-foreground sm:px-6 print:px-0 print:text-black")}>
                <span className="sr-only">Line item</span>
              </th>
              {model.columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn(
                    "px-3 py-2 text-right align-bottom text-xs leading-tight font-medium whitespace-nowrap text-muted-foreground last:pr-4 sm:last:pr-6 print:text-black print:last:pr-0",
                    i === 0 && cols > 1 && model.key !== "soce" && model.key !== "tb" && "text-foreground"
                  )}
                >
                  <span className="block">{c.top}</span>
                  <span className="block font-semibold">{c.bottom}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {model.rows.map((r) => (
              <StatementRow key={r.id} row={r} cols={cols} expanded={expanded.has(r.id)} onToggle={onToggle} />
            ))}
          </tbody>
        </table>
      </div>

      {model.footnotes.length > 0 && (
        <footer className="space-y-1.5 border-t px-4 py-3 text-xs text-muted-foreground sm:px-6 print:border-black print:px-0 print:text-black">
          {model.footnotes.map((f, i) => (
            <p key={i}>
              {f.mark && <span className="mr-1 font-semibold">({f.mark})</span>}
              {f.text}
            </p>
          ))}
        </footer>
      )}
    </article>
  );
}

function StatementRow({ row, cols, expanded, onToggle }: { row: Row; cols: number; expanded: boolean; onToggle: (id: string) => void }) {
  if (row.kind === "heading") {
    return (
      <tr>
        <th
          scope="colgroup"
          colSpan={cols + 1}
          className={cn(
            "px-4 text-left sm:px-6 print:px-0",
            row.level === 1
              ? "pt-5 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase print:text-black"
              : "pt-3 pb-1 font-semibold text-foreground print:text-black"
          )}
        >
          <span className="sticky left-4 sm:left-6">{row.label}</span>
        </th>
      </tr>
    );
  }

  if (row.kind !== "line") {
    const total = row.kind === "total";
    return (
      <tr className={cn("font-semibold", total && "bg-muted/40 print:bg-white")}>
        <th scope="row" className={cn(STICKY, "px-4 py-2 text-left font-semibold sm:px-6 print:px-0", total && "bg-muted/40 print:bg-white")}>
          {row.label}
        </th>
        {row.values.map((v, i) => (
          <td
            key={i}
            className={cn(
              "tabular px-3 py-2 text-right whitespace-nowrap last:pr-4 sm:last:pr-6 print:last:pr-0",
              "border-t border-foreground/30 print:border-black",
              total && "border-b-[3px] border-b-foreground/30 border-double print:border-b-black"
            )}
          >
            {amount(v)}
          </td>
        ))}
      </tr>
    );
  }

  const canExpand = !!row.drill?.length;
  const labelCls = cn("text-left font-normal", row.indent && "pl-3");
  return (
    <>
      <tr className="group hover:bg-muted/40 print:hover:bg-white">
        <th scope="row" className={cn(STICKY, "px-4 py-0 font-normal group-hover:bg-muted/40 sm:px-6 print:px-0 print:group-hover:bg-white")}>
          {canExpand ? (
            <button
              type="button"
              onClick={() => onToggle(row.id)}
              aria-expanded={expanded}
              className="-ml-1 flex min-h-11 w-full items-center gap-1 rounded-md px-1 text-left hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-9"
            >
              <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground transition-transform print:hidden", expanded && "rotate-90")} aria-hidden />
              <span className={labelCls}>
                {row.label}
                {row.mark && <sup className="ml-0.5 text-muted-foreground">({row.mark})</sup>}
              </span>
            </button>
          ) : row.href ? (
            <Link
              href={row.href}
              className={cn(
                "flex min-h-11 items-center rounded-md underline-offset-4 hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-9",
                labelCls
              )}
            >
              {row.label}
            </Link>
          ) : (
            <span className={cn("flex min-h-11 items-center md:min-h-9", labelCls, !canExpand && !row.indent && "pl-5 print:pl-0")}>
              {row.label}
              {row.mark && <sup className="ml-0.5 text-muted-foreground">({row.mark})</sup>}
            </span>
          )}
        </th>
        {row.values.map((v, i) => (
          <td key={i} className="tabular px-3 py-1 text-right whitespace-nowrap last:pr-4 sm:last:pr-6 print:last:pr-0">
            {amount(v)}
          </td>
        ))}
      </tr>
      {canExpand &&
        expanded &&
        row.drill!.map((d) => (
          <tr key={`${row.id}-${d.code ?? d.label}`} className="bg-muted/30 text-xs text-muted-foreground print:bg-white print:text-black">
            <th scope="row" className={cn(STICKY, "bg-muted/30 py-1.5 pr-3 pl-10 text-left font-normal sm:pl-12 print:bg-white print:pl-4")}>
              {d.code ? (
                <Link
                  href={`/accounting/accounts/${d.code}`}
                  className="underline-offset-4 hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {d.label}
                </Link>
              ) : (
                <span className="italic">{d.label}</span>
              )}
            </th>
            {d.values.map((v, i) => (
              <td key={i} className="tabular px-3 py-1.5 text-right whitespace-nowrap last:pr-4 sm:last:pr-6 print:last:pr-0">
                {amount(v)}
              </td>
            ))}
          </tr>
        ))}
    </>
  );
}
