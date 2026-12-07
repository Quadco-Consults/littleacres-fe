"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { addDays, endOfMonth, format, parseISO, subDays, subMonths } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  BookText,
  CheckCircle2,
  Circle,
  HandCoins,
  Landmark,
  Lock,
  LockOpen,
  Receipt,
  RefreshCw,
  Scale,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { Page, PageHeader, KpiCard, KpiGrid, EmptyState, Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Money } from "@/components/accounting/shared/Money";
import { SourceBadge } from "@/components/accounting/shared/SourceBadge";
import { useJournalDetail } from "@/components/accounting/shared/JournalDetailDialog";
import { useDB } from "@/lib/store";
import { cn } from "@/lib/utils";
import { formatCompactCurrency, formatDate, formatKobo, toDateKey } from "@/lib/format";
import { sumDebits } from "@/lib/accounting/ledger";
import { financialPosition, periodPresets, profitOrLoss, trialBalance } from "@/lib/accounting/reports";
import { depreciationSchedule, syncLedger } from "@/lib/accounting/sync";
import { lockPeriod, syncAccounts, updateAccountingSettings } from "@/lib/accounting/actions";
import type { AccountingSettings } from "@/lib/accounting/types";

const MONTHS = Array.from({ length: 12 }, (_, i) => format(new Date(2026, i, 1), "MMMM"));
const compact = (kobo: number) => (kobo < 0 ? `(${formatCompactCurrency(-kobo / 100)})` : formatCompactCurrency(kobo / 100));

type StepState = "done" | "pending" | "na";

interface Step {
  title: string;
  detail: React.ReactNode;
  state: StepState;
  action?: React.ReactNode;
}

export default function AccountingOverviewPage() {
  const db = useDB((d) => d);
  const { accounts, journals, bioValuations, fixedAssets, accountingSettings: settings } = db.ledger;
  const role = db.session?.role;
  const canManage = role === "OWNER" || role === "ACCOUNTANT";
  const isOwner = role === "OWNER";
  const confirm = useConfirm();
  const journal = useJournalDetail();

  const today = toDateKey();
  const presets = useMemo(() => periodPresets(today, settings.fiscalYearStartMonth), [today, settings.fiscalYearStartMonth]);

  // ---------------------------------------------------------------- KPIs
  const position = useMemo(() => financialPosition(accounts, journals, today), [accounts, journals, today]);
  const pl = useMemo(() => profitOrLoss(accounts, journals, presets.ytd!), [accounts, journals, presets]);
  const tb = useMemo(() => trialBalance(accounts, journals, today), [accounts, journals, today]);
  const line = (key: string) => [...position.currentAssets, ...position.currentLiabilities].find((s) => s.key === key)?.total ?? 0;
  const cash = line("CASH");
  const receivables = line("RECEIVABLES");
  const payables = line("PAYABLES");

  // Dry runs of the sync (pure — nothing is written) tell us what is still unposted.
  const pending = useMemo(() => {
    const now = new Date();
    try {
      const ops = syncLedger(db, "check", now, { includeStockTrueUp: false });
      const all = syncLedger(db, "check", now, { includeStockTrueUp: true });
      return { ops: ops.posted + ops.reversed, stock: all.posted + all.reversed - (ops.posted + ops.reversed) };
    } catch {
      // A source record that can't be posted (e.g. into a locked period with bad data) — surface via "Sync now".
      return { ops: 1, stock: 0 };
    }
  }, [db]);

  // ------------------------------------------------------------ actions
  const [busy, setBusy] = useState(false);
  const runSync = (includeStockTrueUp: boolean) => {
    setBusy(true);
    try {
      const r = syncAccounts({ includeStockTrueUp });
      if (!r.posted && !r.reversed) toast.success("Books are up to date", { description: `${r.unchanged} automatic entries checked, nothing to change.` });
      else
        toast.success(includeStockTrueUp ? "Stock reconciled to the ledger" : "Books synced", {
          description: `${r.posted} posted · ${r.reversed} reversed · ${r.unchanged} unchanged`,
        });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sync failed.");
    } finally {
      setBusy(false);
    }
  };

  const reconcileStock = async () => {
    const ok = await confirm({
      title: "Reconcile stock to the ledger?",
      description: (
        <>
          Compares the value of feed, veterinary and supplies stock in the stock register with the inventory accounts. Any difference is
          posted as an inventory adjustment dated today: shortfalls are expensed as consumption; surpluses go to “Goods received not
          invoiced” for you to clear against the supplier invoice. Run it after the month’s stock count.
        </>
      ),
      confirmLabel: "Reconcile stock",
    });
    if (ok) runSync(true);
  };

  // ------------------------------------------------------ month-end close
  const [month, setMonth] = useState(() => format(subMonths(new Date(), 1), "yyyy-MM"));
  const monthStart = `${month}-01`;
  const monthEnd = format(endOfMonth(parseISO(monthStart)), "yyyy-MM-dd");
  const monthLabel = format(parseISO(monthStart), "MMMM yyyy");
  const monthOver = monthEnd < today;
  const locked = !!settings.lockedThrough && settings.lockedThrough >= monthEnd;
  const live = journals.filter((j) => !j.reversedBy && !j.reversalOf);
  const inMonth = (d: string) => d >= monthStart && d <= monthEnd;

  const lockMonth = async () => {
    const ok = await confirm({
      title: `Lock the books through ${formatDate(monthEnd)}?`,
      description: (
        <>
          No journal dated on or before {formatDate(monthEnd)} can be posted or reversed. If a sale, purchase or log in a locked period is
          changed later, the correction posts as a prior-period adjustment on {formatDate(format(addDays(parseISO(monthEnd), 1), "yyyy-MM-dd"))}{" "}
          or the next open date, so the reported figures stay final.
        </>
      ),
      confirmLabel: "Lock period",
    });
    if (!ok) return;
    lockPeriod(monthEnd);
    toast.success(`Books locked through ${formatDate(monthEnd)}`);
  };

  const unlockMonth = async () => {
    const back = format(subDays(parseISO(monthStart), 1), "yyyy-MM-dd");
    const ok = await confirm({
      title: `Unlock ${monthLabel}?`,
      description: (
        <>
          Journals dated from {formatDate(monthStart)} onwards can be posted and reversed again{settings.lockedThrough && settings.lockedThrough > monthEnd ? ", including later months that were locked" : ""}.
          The lock moves back to {formatDate(back)}. Only do this to correct an error before statements are issued — reported figures may change.
        </>
      ),
      confirmLabel: "Unlock",
      destructive: true,
    });
    if (!ok) return;
    lockPeriod(back);
    toast.success(`${monthLabel} unlocked`, { description: `Books now locked through ${formatDate(back)}.` });
  };

  const depExpected = fixedAssets.some((a) => depreciationSchedule(a, month, month).some((r) => r.amount > 0));
  const depPosted = live.some((j) => j.sourceKey === `dep:${month}`);
  const stockDone =
    live.some((j) => j.sourceKey?.startsWith("inv-adjust:") && j.sourceKey.endsWith(`:${month}`)) ||
    live.some((j) => j.source === "STOCK_COUNT" && inMonth(j.date)) ||
    (month === today.slice(0, 7) && pending.stock === 0);
  const bio = bioValuations.filter((v) => inMonth(v.date)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const ecl = live.filter((j) => j.source === "ECL" && inMonth(j.date)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastSync = settings.lastSyncAt ? new Date(settings.lastSyncAt) : null;

  const steps: Step[] = [
    {
      title: "Operations synced",
      state: pending.ops === 0 ? "done" : "pending",
      detail:
        pending.ops === 0
          ? "Every sale, order, purchase, daily log and stock count is posted."
          : `${pending.ops} automatic ${pending.ops === 1 ? "entry is" : "entries are"} waiting to post or reverse.`,
      action: pending.ops > 0 && canManage && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => runSync(false)}>
          <RefreshCw aria-hidden /> Sync now
        </Button>
      ),
    },
    {
      title: "Stock reconciled",
      state: stockDone ? "done" : "pending",
      detail: stockDone
        ? "A stock count or inventory adjustment is recorded for the month."
        : "Count the store, record it on Reconciliation, then reconcile stock to the ledger. Adjustments post on today’s date.",
      action: !stockDone && canManage && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" render={<Link href="/reconciliation" />} nativeButton={false}>
            Stock count
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={reconcileStock}>
            <Warehouse aria-hidden /> Reconcile stock
          </Button>
        </div>
      ),
    },
    {
      title: "Depreciation posted",
      state: depPosted ? "done" : depExpected ? "pending" : "na",
      detail: depPosted
        ? `Depreciation for ${monthLabel} is in the ledger.`
        : depExpected
          ? monthOver
            ? "Posts automatically on the next sync after month end."
            : `Posts automatically after ${formatDate(monthEnd)}.`
          : "No depreciable assets in this month.",
      action: (
        <Button size="sm" variant="ghost" render={<Link href="/accounting/assets" />} nativeButton={false}>
          Asset register <ArrowRight aria-hidden />
        </Button>
      ),
    },
    {
      title: "Biological assets measured",
      state: bio ? "done" : "pending",
      detail: bio
        ? `Measured at fair value less costs to sell on ${formatDate(bio.date)} (${bio.gainOrLoss >= 0 ? "gain" : "loss"} ${formatKobo(Math.abs(bio.gainOrLoss))}).`
        : "Remeasure flocks and herds at fair value less costs to sell (IAS 41) as at month end.",
      action: (
        <Button size="sm" variant={bio ? "ghost" : "outline"} render={<Link href="/accounting/assets" />} nativeButton={false}>
          {bio ? "View" : "Measure"} <ArrowRight aria-hidden />
        </Button>
      ),
    },
    {
      title: "Expected credit losses reviewed",
      state: ecl ? "done" : "pending",
      detail: ecl
        ? `ECL allowance adjusted on ${formatDate(ecl.date)} (${ecl.number}).`
        : "Review receivables ageing and update the allowance for expected credit losses (IFRS 9).",
      action: (
        <Button size="sm" variant={ecl ? "ghost" : "outline"} render={<Link href="/accounting/receivables" />} nativeButton={false}>
          {ecl ? "View" : "Review"} <ArrowRight aria-hidden />
        </Button>
      ),
    },
    {
      title: "Statements reviewed",
      state: locked ? "done" : "pending",
      detail: "Check the statement of profit or loss and the statement of financial position for the month before locking.",
      action: (
        <Button size="sm" variant="outline" render={<Link href="/accounting/statements" />} nativeButton={false}>
          Open statements <ArrowRight aria-hidden />
        </Button>
      ),
    },
    {
      title: "Period locked",
      state: locked ? "done" : "pending",
      detail: locked
        ? `Locked through ${formatDate(settings.lockedThrough!)}.`
        : monthOver
          ? `Lock ${monthLabel} so reported figures can’t change.`
          : `${monthLabel} hasn’t ended yet.`,
      action: canManage ? (
        locked ? (
          isOwner && (
            <Button size="sm" variant="outline" onClick={unlockMonth}>
              <LockOpen aria-hidden /> Unlock
            </Button>
          )
        ) : (
          <Button size="sm" disabled={!monthOver} onClick={lockMonth}>
            <Lock aria-hidden /> Lock through {format(parseISO(monthEnd), "dd MMM")}
          </Button>
        )
      ) : undefined,
    },
  ];
  const doneCount = steps.filter((s) => s.state !== "pending").length;

  const recent = useMemo(
    () => [...journals].sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)).slice(0, 10),
    [journals]
  );

  return (
    <Page>
      <PageHeader
        title="Accounting"
        description="The general ledger, kept in step with farm operations, and the month-end close for IFRS reporting."
        meta={
          settings.lockedThrough ? (
            <Badge variant="neutral">
              <Lock aria-hidden /> Locked through {formatDate(settings.lockedThrough)}
            </Badge>
          ) : undefined
        }
        actions={
          <>
            <Button variant="outline" render={<Link href="/accounting/statements" />} nativeButton={false}>
              Statements
            </Button>
            <Button render={<Link href="/accounting/journals" />} nativeButton={false}>
              <BookText aria-hidden /> Journals
            </Button>
          </>
        }
      />

      {!tb.balanced && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">The trial balance does not balance</p>
            <p>
              Debits {formatKobo(tb.debit)} vs credits {formatKobo(tb.credit)} (difference {formatKobo(Math.abs(tb.debit - tb.credit))}). Don’t
              issue statements until this is investigated.
            </p>
          </div>
        </div>
      )}

      <KpiGrid>
        <KpiCard label="Cash & bank" value={compact(cash)} icon={Landmark} hint={formatKobo(cash, { decimals: 0 })} href="/accounting/accounts?q=cash" />
        <KpiCard
          label="Trade receivables (net of ECL)"
          value={compact(receivables)}
          icon={HandCoins}
          tone="info"
          hint={formatKobo(receivables, { decimals: 0 })}
          href="/accounting/receivables"
        />
        <KpiCard
          label="Trade & other payables"
          value={compact(payables)}
          icon={Receipt}
          tone="warning"
          hint={formatKobo(payables, { decimals: 0 })}
          href="/accounting/receivables"
        />
        <KpiCard
          label="Profit year to date"
          value={compact(pl.profit)}
          icon={TrendingUp}
          tone={pl.profit < 0 ? "danger" : "primary"}
          hint={pl.period.label}
          href="/accounting/statements"
        />
      </KpiGrid>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Books status */}
        <Card>
          <CardHeader>
            <CardTitle>Books status</CardTitle>
            <CardDescription>Operations post to the ledger automatically in the background.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Last sync</dt>
                <dd className="font-medium">{lastSync ? format(lastSync, "dd-MMM-yyyy HH:mm") : "Never"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Unposted changes</dt>
                <dd>
                  {pending.ops === 0 ? <Badge variant="success">None</Badge> : <Badge variant="warning">{pending.ops} pending</Badge>}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Trial balance</dt>
                <dd>
                  {tb.balanced ? (
                    <Badge variant="success">
                      <CheckCircle2 aria-hidden /> Balanced
                    </Badge>
                  ) : (
                    <Badge variant="danger">
                      <AlertTriangle aria-hidden /> Out of balance
                    </Badge>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Stock vs ledger</dt>
                <dd>
                  {pending.stock === 0 ? (
                    <Badge variant="success">Agrees</Badge>
                  ) : (
                    <Badge variant="warning">{pending.stock} adjustment{pending.stock === 1 ? "" : "s"} due</Badge>
                  )}
                </dd>
              </div>
            </dl>
            {canManage && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2 [&>*]:flex-1">
                  <Button variant="outline" disabled={busy} onClick={() => runSync(false)}>
                    <RefreshCw className={cn(busy && "animate-spin")} aria-hidden /> Sync now
                  </Button>
                  <Button variant="outline" disabled={busy} onClick={reconcileStock}>
                    <Warehouse aria-hidden /> Reconcile stock
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Reconcile stock posts an inventory adjustment for any difference between the stock register and the inventory accounts.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Month-end close */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Month-end close</CardTitle>
                <CardDescription>
                  {doneCount} of {steps.length} steps complete for {monthLabel}.
                </CardDescription>
              </div>
              <Input
                type="month"
                aria-label="Month to close"
                className="w-auto"
                value={month}
                max={today.slice(0, 7)}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <ol className="divide-y">
              {steps.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    {s.state === "pending" ? (
                      <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
                    )}
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {i + 1}. {s.title}
                        <Badge variant={s.state === "done" ? "success" : s.state === "na" ? "neutral" : "warning"}>
                          {s.state === "done" ? "Done" : s.state === "na" ? "Not needed" : "Pending"}
                        </Badge>
                      </p>
                      <p className="text-xs text-muted-foreground">{s.detail}</p>
                    </div>
                  </div>
                  {s.action && <div className="shrink-0 pl-8 sm:pl-0">{s.action}</div>}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent journals */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Recent journals</CardTitle>
              <Button variant="ghost" size="sm" render={<Link href="/accounting/journals" />} nativeButton={false}>
                All journals <ArrowRight aria-hidden />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState icon={BookText} title="No journals yet" description="Entries appear as operations are recorded." className="py-6" />
            ) : (
              <ul className="divide-y">
                {recent.map((j) => (
                  <li key={j.id}>
                    <button
                      type="button"
                      onClick={() => journal.open(j.id)}
                      className="flex w-full items-start justify-between gap-3 py-2.5 text-left hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="tabular font-semibold">{j.number}</span>
                          <span className="text-xs text-muted-foreground">{formatDate(j.date)}</span>
                          <SourceBadge source={j.source} />
                          {j.reversedBy && <Badge variant="warning">Reversed</Badge>}
                        </p>
                        <p className="line-clamp-1 text-sm text-muted-foreground">{j.memo}</p>
                      </div>
                      <Money kobo={sumDebits(j.lines)} className="text-sm font-medium" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {canManage ? (
          <SettingsCard key={JSON.stringify([settings.fiscalYearStartMonth, settings.vatRegistered, settings.vatRatePercent])} settings={settings} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Period lock</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {settings.lockedThrough ? `Locked through ${formatDate(settings.lockedThrough)}.` : "No period is locked."}
            </CardContent>
          </Card>
        )}
      </div>

      {journal.dialog}
    </Page>
  );
}

function SettingsCard({ settings }: { settings: AccountingSettings }) {
  const [fyStart, setFyStart] = useState(settings.fiscalYearStartMonth);
  const [vat, setVat] = useState(settings.vatRegistered);
  const [rate, setRate] = useState(String(settings.vatRatePercent));
  const [error, setError] = useState<string>();
  const dirty = fyStart !== settings.fiscalYearStartMonth || vat !== settings.vatRegistered || Number(rate) !== settings.vatRatePercent;

  const save = () => {
    const r = Number(rate);
    if (vat && (!rate.trim() || !Number.isFinite(r) || r <= 0 || r > 100)) {
      setError("Enter a rate between 0 and 100, e.g. 7.5");
      return;
    }
    try {
      updateAccountingSettings({ fiscalYearStartMonth: fyStart, vatRegistered: vat, vatRatePercent: Number.isFinite(r) ? r : settings.vatRatePercent });
      toast.success("Accounting settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn’t save settings.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scale className="size-4 text-muted-foreground" aria-hidden /> Accounting settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field label="Financial year starts" hint="Drives year-to-date figures and the statements’ default period.">
          <Select value={String(fyStart)} onValueChange={(v) => v && setFyStart(Number(v))}>
            <SelectTrigger aria-label="Financial year starts">
              <SelectValue>{MONTHS[fyStart - 1]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={m} value={String(i + 1)}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="space-y-2">
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium md:min-h-9">
            VAT registered
            <Switch checked={vat} onCheckedChange={setVat} />
          </label>
          <p className="text-xs text-muted-foreground">
            Farm produce (eggs, live birds, milk) is VAT-exempt in Nigeria, so sales carry no output VAT. Registration only affects
            purchases: when on, VAT on inputs is recorded as recoverable instead of being added to cost.
          </p>
        </div>
        {vat && (
          <Field label="VAT rate (%)" htmlFor="vat-rate" required error={error}>
            <Input
              id="vat-rate"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.1"
              value={rate}
              onChange={(e) => {
                setRate(e.target.value);
                setError(undefined);
              }}
              aria-invalid={!!error}
            />
          </Field>
        )}
        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3 text-sm">
          <span className="text-muted-foreground">Books locked through</span>
          <span className="font-medium">{settings.lockedThrough ? formatDate(settings.lockedThrough) : "Not locked"}</span>
        </div>
        <Button className="w-full" disabled={!dirty} onClick={save}>
          Save settings
        </Button>
      </CardContent>
    </Card>
  );
}
