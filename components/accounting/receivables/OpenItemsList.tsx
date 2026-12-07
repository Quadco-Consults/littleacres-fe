"use client";

import { Fragment, useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Inbox } from "lucide-react";
import { EmptyState } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatKobo } from "@/lib/format";
import { AGE_BUCKET_LABELS, type OpenItem } from "@/lib/accounting/valuation";
import { BUCKET_BADGE } from "./AgeingSummary";

interface Group {
  party: string;
  items: OpenItem[];
  total: number;
  oldest: number;
}

function groupItems(items: OpenItem[]): Group[] {
  const map = new Map<string, Group>();
  for (const i of items) {
    const key = i.party.trim() || "Unnamed";
    const g = map.get(key) ?? { party: key, items: [], total: 0, oldest: 0 };
    g.items.push(i);
    g.total += i.amount;
    g.oldest = Math.max(g.oldest, i.days);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

function BucketBadge({ item }: { item: OpenItem }) {
  return <Badge variant={BUCKET_BADGE[item.bucket]}>{AGE_BUCKET_LABELS[item.bucket]}</Badge>;
}

export function OpenItemsList({
  items,
  partyLabel,
  emptyTitle,
  emptyDescription,
}: {
  items: OpenItem[];
  partyLabel: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const groups = useMemo(() => groupItems(items), [items]);
  const grand = items.reduce((t, i) => t + i.amount, 0);

  if (!items.length)
    return (
      <Card>
        <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
      </Card>
    );

  return (
    <>
      {/* Phones: one card per party */}
      <div className="space-y-3 md:hidden">
        {groups.map((g) => (
          <Card key={g.party} className="gap-0 py-0">
            <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{g.party}</p>
                <p className="text-xs text-muted-foreground">
                  {g.items.length} open · oldest {g.oldest} days
                </p>
              </div>
              <p className="tabular font-semibold text-foreground">{formatKobo(g.total)}</p>
            </div>
            <ul className="divide-y">
              {g.items.map((i) => (
                <li key={i.id}>
                  <Link href={i.href} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5 hover:bg-muted/50">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm text-foreground">{i.reference}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatDate(i.date)}</span>
                        <span className="tabular">{i.days} days</span>
                        <BucketBadge item={i} />
                      </div>
                    </div>
                    <span className="tabular shrink-0 text-sm font-medium">{formatKobo(i.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
        <div className="flex justify-between rounded-xl border bg-muted/50 px-4 py-3 text-sm font-semibold">
          <span>Total</span>
          <span className="tabular">{formatKobo(grand)}</span>
        </div>
      </div>

      {/* Desktop: grouped table */}
      <Card className="hidden py-0 md:flex">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{partyLabel} / document</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Days outstanding</TableHead>
              <TableHead>Age</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Source</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((g) => (
              <Fragment key={g.party}>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableCell className="font-semibold text-foreground">
                    {g.party}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">{g.items.length} open</span>
                  </TableCell>
                  <TableCell />
                  <TableCell className="tabular text-right text-muted-foreground">oldest {g.oldest}</TableCell>
                  <TableCell />
                  <TableCell className="tabular text-right font-semibold">{formatKobo(g.total)}</TableCell>
                  <TableCell />
                </TableRow>
                {g.items.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="pl-8 text-muted-foreground">{i.reference}</TableCell>
                    <TableCell>{formatDate(i.date)}</TableCell>
                    <TableCell className="tabular text-right">{i.days}</TableCell>
                    <TableCell>
                      <BucketBadge item={i} />
                    </TableCell>
                    <TableCell className="tabular text-right">{formatKobo(i.amount)}</TableCell>
                    <TableCell>
                      <Link
                        href={i.href}
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`Open ${i.reference} for ${i.party}`}
                        title="Open source record"
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Total ({items.length} items)</TableCell>
              <TableCell colSpan={3} />
              <TableCell className="tabular text-right font-semibold">{formatKobo(grand)}</TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </>
  );
}
