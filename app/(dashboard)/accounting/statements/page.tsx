"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronsDownUp, ChevronsUpDown, Download, Lock, Printer } from "lucide-react";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IfrsBasis } from "@/components/accounting/statements/IfrsBasis";
import { PeriodControls, isPresetKey, type PresetKey } from "@/components/accounting/statements/PeriodControls";
import { PositionKpis, ProfitKpis } from "@/components/accounting/statements/StatementKpis";
import { StatementTable } from "@/components/accounting/statements/StatementTable";
import { downloadCsv, statementCsv } from "@/components/accounting/statements/csv";
import {
  STATEMENT_TABS,
  buildCashFlows,
  buildChangesInEquity,
  buildFinancialPosition,
  buildProfitOrLoss,
  buildTrialBalance,
  dayBefore,
  isStatementKey,
  type StatementKey,
  type StatementModel,
} from "@/components/accounting/statements/model";
import { periodPresets, previousPeriod, type FinancialPosition, type Period, type ProfitOrLoss } from "@/lib/accounting/reports";
import { formatDate, toDateKey } from "@/lib/format";
import { useDB } from "@/lib/store";
import { cn } from "@/lib/utils";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function StatementsPage() {
  return (
    <Suspense fallback={<Page><p className="text-sm text-muted-foreground">Loading statements…</p></Page>}>
      <Statements />
    </Suspense>
  );
}

function Statements() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const ledger = useDB((db) => db.ledger);
  const farmName = useDB((db) => db.settings.farmName);
  const settings = ledger.accountingSettings;

  const today = toDateKey();
  const presets = useMemo(() => periodPresets(today, settings.fiscalYearStartMonth), [today, settings.fiscalYearStartMonth]);

  // ---- URL state: ?s=pl&p=ytd | ?p=custom&from=…&to=… &cmp=0
  const tab: StatementKey = isStatementKey(params.get("s")) ? (params.get("s") as StatementKey) : "pl";
  const presetParam = params.get("p");
  const preset: PresetKey = isPresetKey(presetParam) ? presetParam : "ytd";
  const comparatives = params.get("cmp") !== "0";
  const customFrom = params.get("from") ?? "";
  const customTo = params.get("to") ?? "";

  const { period, error } = useMemo((): { period: Period; error?: string } => {
    if (preset !== "custom") return { period: presets[preset]! };
    if (!DATE_RE.test(customFrom) || !DATE_RE.test(customTo)) return { period: presets.ytd!, error: "Choose both dates. Showing year to date." };
    if (customFrom > customTo) return { period: presets.ytd!, error: "The start date must be on or before the end date. Showing year to date." };
    return { period: { from: customFrom, to: customTo, label: `${formatDate(customFrom)} – ${formatDate(customTo)}` } };
  }, [preset, presets, customFrom, customTo]);

  const setParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null) next.delete(k);
        else next.set(k, v);
      }
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router]
  );

  // ---- expanded rows (reset when the statement changes)
  const [expandedState, setExpandedState] = useState<{ tab: StatementKey; ids: Set<string> }>({ tab, ids: new Set() });
  const expanded = expandedState.tab === tab ? expandedState.ids : new Set<string>();
  const toggle = (id: string) =>
    setExpandedState(() => {
      const ids = new Set(expanded);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      return { tab, ids };
    });

  // ---- build statements
  const comparative = useMemo(() => (comparatives ? previousPeriod(period) : null), [comparatives, period]);
  const built = useMemo((): { model: StatementModel; pl?: ProfitOrLoss[]; fp?: FinancialPosition[] } => {
    const input = { accounts: ledger.accounts, journals: ledger.journals, period, comparative };
    switch (tab) {
      case "pl": {
        const r = buildProfitOrLoss(input);
        return { model: r.model, pl: r.reports };
      }
      case "fp": {
        const r = buildFinancialPosition(input);
        return { model: r.model, fp: r.reports };
      }
      case "cf":
        return { model: buildCashFlows(input) };
      case "soce":
        return { model: buildChangesInEquity(input) };
      case "tb":
        return { model: buildTrialBalance({ ...input, comparative: null }) };
    }  }, [tab, ledger.accounts, ledger.journals, period, comparative]);
  const model: StatementModel = built.model;

  const expandable = model.rows.filter((r) => r.kind === "line" && r.drill?.length).map((r) => r.id);
  const allExpanded = expandable.length > 0 && expandable.every((id) => expanded.has(id));

  const asAt = tab === "fp" || tab === "tb";
  const comparativeHint =
    tab === "tb"
      ? "Not presented for the trial balance"
      : tab === "fp"
        ? `As at ${formatDate(dayBefore(period.from))} (IAS 1.38)`
        : `${formatDate(previousPeriod(period).from)} to ${formatDate(previousPeriod(period).to)}`;

  const exportCsv = () => {
    const name = `${model.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${period.to}.csv`;
    downloadCsv(statementCsv(model, farmName, expanded), name);
    toast.success("CSV downloaded", { description: name });
  };

  const locked = settings.lockedThrough;

  return (
    <Page>
      <PageHeader
        title="Financial statements"
        description="IFRS statements built live from the general ledger. Expand a line to see the accounts behind it."
        back={{ href: "/accounting", label: "Accounting" }}
        meta={
          locked ? (
            <Badge variant="info">
              <Lock aria-hidden />
              Locked through {formatDate(locked)}
            </Badge>
          ) : (
            <Badge variant="neutral">No periods locked</Badge>
          )
        }
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} className="print:hidden">
              <Download aria-hidden />
              Export CSV
            </Button>
            <Button onClick={() => window.print()} className="print:hidden">
              <Printer aria-hidden />
              Print
            </Button>
          </>
        }
      />

      <nav aria-label="Statements" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 print:hidden">
        <div role="tablist" className="inline-flex min-w-max gap-1 rounded-lg bg-muted p-1">
          {STATEMENT_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setParams({ s: t.key })}
              className={cn(
                "min-h-11 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-9",
                tab === t.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <PeriodControls
        preset={preset}
        from={preset === "custom" && customFrom ? customFrom : period.from}
        to={preset === "custom" && customTo ? customTo : period.to}
        comparatives={comparatives}
        asAtOnly={asAt}
        error={error}
        onPreset={(p) =>
          p === "custom" ? setParams({ p, from: period.from, to: period.to }) : setParams({ p, from: null, to: null })
        }
        onCustom={(from, to) => setParams({ p: "custom", from, to })}
        onComparatives={(on) => setParams({ cmp: on ? null : "0" })}
        comparativeHint={comparativeHint}
      />

      {built.pl && <ProfitKpis cur={built.pl[0]!} prev={built.pl[1]} />}
      {built.fp && <PositionKpis cur={built.fp[0]!} />}

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <p className="text-xs text-muted-foreground">
          Ledger from {formatDate(settings.ledgerStartDate)}
          {settings.lastSyncAt ? ` · synced ${formatDate(settings.lastSyncAt)}` : ""} ·{" "}
          <Link href="/accounting/journals" className="font-medium text-primary underline-offset-4 hover:underline">
            Journals
          </Link>
        </p>
        {expandable.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpandedState({ tab, ids: allExpanded ? new Set() : new Set(expandable) })}
          >
            {allExpanded ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
            {allExpanded ? "Collapse all" : "Expand all"}
          </Button>
        )}
      </div>

      <StatementTable model={model} entityName={farmName} expanded={expanded} onToggle={toggle} />

      <IfrsBasis />
    </Page>
  );
}
