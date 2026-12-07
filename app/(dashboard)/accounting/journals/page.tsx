"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookText, Plus, Search, X } from "lucide-react";
import { Page, PageHeader, EmptyState } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { JournalDetailDialog } from "@/components/accounting/shared/JournalDetailDialog";
import { JournalEditorDialog } from "@/components/accounting/journals/JournalEditorDialog";
import { Money } from "@/components/accounting/shared/Money";
import { SourceBadge } from "@/components/accounting/shared/SourceBadge";
import { SOURCE_LABELS } from "@/components/accounting/shared/sourceLink";
import { useDB } from "@/lib/store";
import { formatDate, formatNumber } from "@/lib/format";
import { sumDebits } from "@/lib/accounting/ledger";
import type { JournalEntry, JournalSource } from "@/lib/accounting/types";

const SOURCES: JournalSource[] = [
  "MANUAL",
  "SALE",
  "RECEIPT",
  "ORDER",
  "PURCHASE",
  "PAYMENT",
  "FEED",
  "CONSUMABLES",
  "STOCK_COUNT",
  "INVENTORY_ADJUSTMENT",
  "DEPRECIATION",
  "FAIR_VALUE",
  "ECL",
  "OPENING",
  "REVERSAL",
];

const PAGE_SIZE = 50;

function isSource(v: string | null): v is JournalSource {
  return !!v && (SOURCES as string[]).includes(v);
}

function JournalsView() {
  const params = useSearchParams();
  const journals = useDB((d) => d.ledger.journals);
  const accounts = useDB((d) => d.ledger.accounts);
  const role = useDB((d) => d.session?.role);
  const canPost = role === "OWNER" || role === "ACCOUNTANT";

  const [query, setQuery] = useState("");
  const [source, setSource] = useState<JournalSource | "ALL">(() => (isSource(params.get("source")) ? (params.get("source") as JournalSource) : "ALL"));
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");
  const [hideReversed, setHideReversed] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [openId, setOpenId] = useState<string | null>(params.get("j"));
  const [editor, setEditor] = useState({ open: false, key: 0 });

  const names = useMemo(() => new Map(accounts.map((a) => [a.code, a.name.toLowerCase()])), [accounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return journals
      .filter((j) => {
        if (source !== "ALL" && j.source !== source) return false;
        if (from && j.date < from) return false;
        if (to && j.date > to) return false;
        if (hideReversed && (j.reversedBy || j.reversalOf)) return false;
        if (!q) return true;
        return (
          j.number.toLowerCase().includes(q) ||
          j.memo.toLowerCase().includes(q) ||
          (j.reference ?? "").toLowerCase().includes(q) ||
          j.lines.some((l) => l.account.startsWith(q) || (names.get(l.account) ?? "").includes(q) || (l.memo ?? "").toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number));
  }, [journals, query, source, from, to, hideReversed, names]);

  const visible = filtered.slice(0, limit);
  const total = filtered.reduce((t, j) => t + sumDebits(j.lines), 0);
  const hasFilters = !!query || source !== "ALL" || !!from || !!to || hideReversed;

  const clear = () => {
    setQuery("");
    setSource("ALL");
    setFrom("");
    setTo("");
    setHideReversed(false);
    setLimit(PAGE_SIZE);
  };

  const flags = (j: JournalEntry) => (
    <>
      {j.reversedBy && <Badge variant="warning">Reversed</Badge>}
      {j.reversalOf && <Badge variant="info">Reversal</Badge>}
    </>
  );

  return (
    <Page>
      <PageHeader
        title="General journal"
        description="Every posting in the ledger. Automatic entries come from sales, purchases, the daily log and stock counts; manual journals cover the rest."
        actions={
          canPost && (
            <Button onClick={() => setEditor((e) => ({ open: true, key: e.key + 1 }))}>
              <Plus aria-hidden /> New journal
            </Button>
          )
        }
      />

      <Card className="gap-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_10rem_10rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              aria-label="Search journals"
              placeholder="Number, description or account"
              className="pl-9"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE_SIZE);
              }}
            />
          </div>
          <Select
            value={source}
            onValueChange={(v) => {
              setSource((v as JournalSource | "ALL" | null) ?? "ALL");
              setLimit(PAGE_SIZE);
            }}
          >
            <SelectTrigger aria-label="Source">
              <SelectValue>{source === "ALL" ? "All sources" : SOURCE_LABELS[source]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All sources</SelectItem>
              {SOURCES.map((s) => (
                <SelectItem key={s} value={s}>
                  {SOURCE_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
            <Switch checked={hideReversed} onCheckedChange={setHideReversed} />
            Hide reversed pairs
          </label>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="tabular">
              {formatNumber(filtered.length)} {filtered.length === 1 ? "journal" : "journals"}
            </span>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clear}>
                <X aria-hidden /> Clear filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookText}
            title={journals.length ? "No journals match" : "No journals yet"}
            description={
              journals.length
                ? "Try a different search, source or date range."
                : "Entries post automatically as sales, purchases and daily logs are recorded."
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clear}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          {/* Phones */}
          <ul className="space-y-2 md:hidden">
            {visible.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(j.id)}
                  className="w-full rounded-xl border bg-card p-4 text-left shadow-xs focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="tabular font-semibold">{j.number}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(j.date)}</p>
                    </div>
                    <Money kobo={sumDebits(j.lines)} className="font-semibold" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm">{j.memo}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <SourceBadge source={j.source} />
                    {flags(j)}
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* md+ */}
          <Card className="hidden py-0 md:flex">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((j) => (
                  <TableRow key={j.id} className="cursor-pointer" onClick={() => setOpenId(j.id)}>
                    <TableCell className="whitespace-nowrap">
                      <button
                        type="button"
                        className="tabular font-semibold text-foreground hover:text-primary hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenId(j.id);
                        }}
                      >
                        {j.number}
                      </button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(j.date)}</TableCell>
                    <TableCell className="max-w-md">
                      <span className="line-clamp-1">{j.memo}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <SourceBadge source={j.source} />
                        {flags(j)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Money kobo={sumDebits(j.lines)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              {visible.length === filtered.length && (
                <tfoot>
                  <tr className="border-t-2 font-semibold">
                    <td className="p-2 pl-4" colSpan={4}>
                      Total debits
                    </td>
                    <td className="p-2 pr-4">
                      <Money kobo={total} />
                    </td>
                  </tr>
                </tfoot>
              )}
            </Table>
          </Card>

          {visible.length < filtered.length && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted-foreground">
                Showing {formatNumber(visible.length)} of {formatNumber(filtered.length)}
              </p>
              <Button variant="outline" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
              </Button>
            </div>
          )}
        </>
      )}

      <JournalDetailDialog journalId={openId} onJournalChange={setOpenId} />
      {canPost && (
        <JournalEditorDialog
          key={editor.key}
          open={editor.open}
          onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}
          onPosted={(id) => setOpenId(id)}
        />
      )}
    </Page>
  );
}

export default function JournalsPage() {
  return (
    <Suspense>
      <JournalsView />
    </Suspense>
  );
}
