"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Download, FileQuestion, Pencil, ScrollText } from "lucide-react";
import { Page, PageHeader, EmptyState } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Money } from "@/components/accounting/shared/Money";
import { SourceBadge } from "@/components/accounting/shared/SourceBadge";
import { useJournalDetail } from "@/components/accounting/shared/JournalDetailDialog";
import { AccountFormDialog } from "@/components/accounting/shared/AccountFormDialog";
import { downloadCsv } from "@/components/accounting/shared/csv";
import { useDB } from "@/lib/store";
import { formatDate, formatKobo, toDateKey } from "@/lib/format";
import { CLASS_LABELS, LINE_LABELS, isDebitNormal } from "@/lib/accounting/chartOfAccounts";
import { accountLedger } from "@/lib/accounting/ledger";
import { periodPresets } from "@/lib/accounting/reports";

type PresetKey = "thisMonth" | "lastMonth" | "thisQuarter" | "ytd" | "lastYear" | "all" | "custom";
const PRESET_LABELS: Record<PresetKey, string> = {
  thisMonth: "This month",
  lastMonth: "Last month",
  thisQuarter: "Quarter to date",
  ytd: "Year to date",
  lastYear: "Last financial year",
  all: "All dates",
  custom: "Custom range",
};

export default function AccountLedgerPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code ?? "");
  const accounts = useDB((d) => d.ledger.accounts);
  const journals = useDB((d) => d.ledger.journals);
  const fyStart = useDB((d) => d.ledger.accountingSettings.fiscalYearStartMonth);
  const role = useDB((d) => d.session?.role);
  const canEdit = role === "OWNER" || role === "ACCOUNTANT";
  const account = accounts.find((a) => a.code === code);
  const journal = useJournalDetail();

  const today = toDateKey();
  const presets = useMemo(() => periodPresets(today, fyStart), [today, fyStart]);
  const [preset, setPreset] = useState<PresetKey>("ytd");
  const [custom, setCustom] = useState(() => ({ from: presets.ytd!.from, to: today }));
  const [edit, setEdit] = useState({ open: false, key: 0 });

  const range = preset === "all" ? { from: "", to: "" } : preset === "custom" ? custom : { from: presets[preset]!.from, to: presets[preset]!.to };
  const rangeLabel =
    preset === "all"
      ? "All dates"
      : preset === "custom"
        ? `${range.from ? formatDate(range.from) : "Start"} – ${range.to ? formatDate(range.to) : "today"}`
        : presets[preset]!.label;

  const ledger = useMemo(
    () => (account ? accountLedger(journals, account, { from: range.from || undefined, to: range.to || undefined }) : null),
    [journals, account, range.from, range.to]
  );

  if (!account || !ledger) {
    return (
      <Page>
        <PageHeader title="Account ledger" back={{ href: "/accounting/accounts", label: "Chart of accounts" }} />
        <Card>
          <EmptyState
            icon={FileQuestion}
            title={`No account ${code}`}
            description="The code may have been mistyped, or the account was never created."
            action={
              <Button render={<Link href="/accounting/accounts" />} nativeButton={false}>
                Back to chart of accounts
              </Button>
            }
          />
        </Card>
      </Page>
    );
  }

  const totalDr = ledger.rows.reduce((t, r) => t + r.line.debit, 0);
  const totalCr = ledger.rows.reduce((t, r) => t + r.line.credit, 0);
  const normal = isDebitNormal(account) ? "debit" : "credit";

  const exportCsv = () => {
    const amt = (k: number) => (k / 100).toFixed(2);
    downloadCsv(`ledger-${account.code}-${range.from || "start"}-${range.to || today}.csv`, [
      [`${account.code} ${account.name}`],
      [`Period: ${rangeLabel}`],
      [],
      ["Date", "Journal", "Source", "Description", "Line memo", "Debit", "Credit", "Balance"],
      [range.from || "", "", "", "Opening balance", "", "", "", amt(ledger.opening)],
      ...ledger.rows.map((r) => [r.entry.date, r.entry.number, r.entry.source, r.entry.memo, r.line.memo ?? "", r.line.debit ? amt(r.line.debit) : "", r.line.credit ? amt(r.line.credit) : "", amt(r.balance)]),
      [range.to || today, "", "", "Closing balance", "", amt(totalDr), amt(totalCr), amt(ledger.closing)],
    ]);
  };

  return (
    <Page>
      <PageHeader
        title={`${account.code} ${account.name}`}
        back={{ href: "/accounting/accounts", label: "Chart of accounts" }}
        meta={
          <>
            <Badge variant="secondary">{CLASS_LABELS[account.class]}</Badge>
            {account.system && <Badge variant="neutral">System</Badge>}
            {account.contra && <Badge variant="info">Contra</Badge>}
            {!account.active && <Badge variant="warning">Inactive</Badge>}
          </>
        }
        description={
          <>
            {LINE_LABELS[account.line]} · normal {normal} balance
            {account.description ? ` · ${account.description}` : ""}
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download aria-hidden /> Export CSV
            </Button>
            {canEdit && (
              <Button variant="outline" onClick={() => setEdit((e) => ({ open: true, key: e.key + 1 }))}>
                <Pencil aria-hidden /> Edit account
              </Button>
            )}
          </>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[14rem_auto] sm:items-end">
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Period</span>
            <Select value={preset} onValueChange={(v) => v && setPreset(v as PresetKey)}>
              <SelectTrigger aria-label="Period">
                <SelectValue>{PRESET_LABELS[preset]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PRESET_LABELS) as PresetKey[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {PRESET_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          {preset === "custom" ? (
            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              <label className="space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">From</span>
                <Input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">To</span>
                <Input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
              </label>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground sm:pb-2">{rangeLabel}</p>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Opening balance", value: ledger.opening },
          { label: "Debits", value: totalDr },
          { label: "Credits", value: totalCr },
          { label: "Closing balance", value: ledger.closing },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-3 shadow-xs">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <Money kobo={s.value} tone="auto" className="mt-1 text-left text-lg font-semibold" />
          </div>
        ))}
      </div>

      {ledger.rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={ScrollText}
            title="No postings in this period"
            description={`The balance stayed at ${formatKobo(ledger.closing)}. Choose a wider period to see earlier activity.`}
            action={
              preset !== "all" ? (
                <Button variant="outline" onClick={() => setPreset("all")}>
                  Show all dates
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          {/* Phones */}
          <ul className="divide-y rounded-xl border bg-card md:hidden">
            <li className="flex justify-between gap-3 p-3 text-sm">
              <span className="text-muted-foreground">Opening balance</span>
              <Money kobo={ledger.opening} tone="auto" className="font-semibold" />
            </li>
            {ledger.rows.map((r, i) => (
              <li key={`${r.entry.id}-${i}`}>
                <button type="button" onClick={() => journal.open(r.entry.id)} className="w-full p-3 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="tabular text-sm font-semibold">{r.entry.number}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(r.entry.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="tabular text-sm font-semibold">
                        {r.line.debit ? `Dr ${formatKobo(r.line.debit)}` : `Cr ${formatKobo(r.line.credit)}`}
                      </p>
                      <p className="tabular text-xs text-muted-foreground">Bal {formatKobo(r.balance)}</p>
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm">{r.line.memo ? `${r.entry.memo} — ${r.line.memo}` : r.entry.memo}</p>
                </button>
              </li>
            ))}
            <li className="flex justify-between gap-3 p-3 text-sm font-semibold">
              <span>Closing balance</span>
              <Money kobo={ledger.closing} tone="auto" />
            </li>
          </ul>

          {/* md+ */}
          <Card className="hidden py-0 md:flex">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Journal</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableCell className="text-muted-foreground">{range.from ? formatDate(range.from) : "—"}</TableCell>
                  <TableCell colSpan={4} className="font-medium">
                    Opening balance
                  </TableCell>
                  <TableCell>
                    <Money kobo={ledger.opening} tone="auto" className="font-medium" />
                  </TableCell>
                </TableRow>
                {ledger.rows.map((r, i) => (
                  <TableRow key={`${r.entry.id}-${i}`}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(r.entry.date)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <button
                        type="button"
                        className="tabular font-semibold text-foreground hover:text-primary hover:underline"
                        onClick={() => journal.open(r.entry.id)}
                      >
                        {r.entry.number}
                      </button>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="line-clamp-1">{r.entry.memo}</span>
                        {r.entry.source !== "MANUAL" && <SourceBadge source={r.entry.source} />}
                        {r.entry.reversedBy && <Badge variant="warning">Reversed</Badge>}
                      </div>
                      {r.line.memo && <p className="text-xs text-muted-foreground">{r.line.memo}</p>}
                    </TableCell>
                    <TableCell>{r.line.debit ? <Money kobo={r.line.debit} /> : null}</TableCell>
                    <TableCell>{r.line.credit ? <Money kobo={r.line.credit} /> : null}</TableCell>
                    <TableCell>
                      <Money kobo={r.balance} tone="auto" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <tfoot>
                <tr className="border-t-2 font-semibold">
                  <td className="p-2 pl-4 text-muted-foreground">{range.to ? formatDate(range.to) : formatDate(today)}</td>
                  <td className="p-2" colSpan={2}>
                    Closing balance
                  </td>
                  <td className="p-2">
                    <Money kobo={totalDr} />
                  </td>
                  <td className="p-2">
                    <Money kobo={totalCr} />
                  </td>
                  <td className="p-2 pr-4">
                    <Money kobo={ledger.closing} tone="auto" />
                  </td>
                </tr>
              </tfoot>
            </Table>
          </Card>
        </>
      )}

      {journal.dialog}
      {canEdit && <AccountFormDialog key={edit.key} open={edit.open} account={account} onOpenChange={(open) => setEdit((e) => ({ ...e, open }))} />}
    </Page>
  );
}
