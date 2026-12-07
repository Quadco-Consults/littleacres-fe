"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, ListTree, Pencil, Plus, Search } from "lucide-react";
import { Page, PageHeader, EmptyState } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountFormDialog } from "@/components/accounting/shared/AccountFormDialog";
import { Money } from "@/components/accounting/shared/Money";
import { accountHref } from "@/components/accounting/shared/sourceLink";
import { useDB } from "@/lib/store";
import { formatDate, toDateKey } from "@/lib/format";
import { CLASS_LABELS, LINE_LABELS } from "@/lib/accounting/chartOfAccounts";
import { movements, naturalBalance } from "@/lib/accounting/ledger";
import type { Account, AccountClass } from "@/lib/accounting/types";

const CLASSES: AccountClass[] = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];

function Flags({ a }: { a: Account }) {
  return (
    <>
      {a.system && <Badge variant="neutral">System</Badge>}
      {a.contra && <Badge variant="info">Contra</Badge>}
      {!a.active && <Badge variant="warning">Inactive</Badge>}
    </>
  );
}

function ChartOfAccountsView() {
  const params = useSearchParams();
  const accounts = useDB((d) => d.ledger.accounts);
  const journals = useDB((d) => d.ledger.journals);
  const role = useDB((d) => d.session?.role);
  const canEdit = role === "OWNER" || role === "ACCOUNTANT";

  const [asOf, setAsOf] = useState(() => toDateKey());
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [showInactive, setShowInactive] = useState(true);
  const [dialog, setDialog] = useState<{ open: boolean; account?: Account; key: number }>({ open: false, key: 0 });

  const m = useMemo(() => movements(journals, { to: asOf || undefined }), [journals, asOf]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CLASSES.map((cls) => {
      const rows = accounts
        .filter((a) => a.class === cls)
        .filter((a) => showInactive || a.active)
        .filter((a) => !q || a.code.startsWith(q) || a.name.toLowerCase().includes(q) || LINE_LABELS[a.line].toLowerCase().includes(q))
        .map((a) => {
          // Contra accounts reduce their class total; show their own natural balance but net them in the subtotal.
          const bal = naturalBalance(a, m.get(a.code));
          return { a, bal, net: a.contra ? -bal : bal };
        });
      return { cls, rows, total: rows.reduce((t, r) => t + r.net, 0) };
    }).filter((g) => g.rows.length);
  }, [accounts, m, query, showInactive]);

  const openDialog = (account?: Account) => setDialog((d) => ({ open: true, account, key: d.key + 1 }));

  return (
    <Page>
      <PageHeader
        title="Chart of accounts"
        description="Ledger accounts grouped by class, with each account’s balance in its normal direction. Open an account for its general ledger."
        actions={
          canEdit && (
            <Button onClick={() => openDialog()}>
              <Plus aria-hidden /> New account
            </Button>
          )
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-end">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Search accounts" placeholder="Code, name or statement line" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Balances as at</span>
            <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} aria-label="Balances as at" />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
            <Switch checked={showInactive} onCheckedChange={setShowInactive} />
            Show inactive
          </label>
        </div>
      </Card>

      {groups.length === 0 ? (
        <Card>
          <EmptyState icon={ListTree} title="No accounts match" description="Try a different code or name." />
        </Card>
      ) : (
        groups.map((g) => (
          <section key={g.cls} className="space-y-2" aria-labelledby={`cls-${g.cls}`}>
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 id={`cls-${g.cls}`} className="text-lg font-semibold">
                {CLASS_LABELS[g.cls]}
              </h2>
              <p className="text-sm text-muted-foreground">
                Total <Money kobo={g.total} className="inline font-semibold text-foreground" />
              </p>
            </div>

            {/* Phones */}
            <ul className="divide-y rounded-xl border bg-card md:hidden">
              {g.rows.map(({ a, bal }) => (
                <li key={a.code} className="flex items-stretch">
                  <Link href={accountHref(a.code)} className="min-w-0 flex-1 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 font-medium">
                        <span className="tabular text-muted-foreground">{a.code}</span> {a.name}
                      </p>
                      <Money kobo={bal} tone="auto" className="font-semibold" />
                    </div>
                    <p className="text-xs text-muted-foreground">{LINE_LABELS[a.line]}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
                      <Flags a={a} />
                    </div>
                  </Link>
                  {canEdit ? (
                    <Button variant="ghost" size="icon" className="m-1 self-center" aria-label={`Edit ${a.code}`} onClick={() => openDialog(a)}>
                      <Pencil aria-hidden />
                    </Button>
                  ) : (
                    <ChevronRight className="m-3 size-4 self-center text-muted-foreground" aria-hidden />
                  )}
                </li>
              ))}
            </ul>

            {/* md+ */}
            <Card className="hidden py-0 md:flex">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Code</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Statement line</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    {canEdit && (
                      <TableHead className="w-12">
                        <span className="sr-only">Edit</span>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {g.rows.map(({ a, bal }) => (
                    <TableRow key={a.code}>
                      <TableCell className="tabular text-muted-foreground">{a.code}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={accountHref(a.code)} className="font-medium text-foreground hover:text-primary hover:underline">
                            {a.name}
                          </Link>
                          <Flags a={a} />
                        </div>
                        {a.description && <p className="text-xs text-muted-foreground">{a.description}</p>}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{LINE_LABELS[a.line]}</TableCell>
                      <TableCell>
                        <Money kobo={bal} tone="auto" dashZero />
                      </TableCell>
                      {canEdit && (
                        <TableCell>
                          <Button variant="ghost" size="icon" aria-label={`Edit ${a.code}`} onClick={() => openDialog(a)}>
                            <Pencil aria-hidden />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
                <tfoot>
                  <tr className="border-t-2 font-semibold">
                    <td className="p-2 pl-4" colSpan={3}>
                      Total {CLASS_LABELS[g.cls].toLowerCase()} {asOf ? `at ${formatDate(asOf)}` : ""}
                    </td>
                    <td className="p-2">
                      <Money kobo={g.total} />
                    </td>
                    {canEdit && <td />}
                  </tr>
                </tfoot>
              </Table>
            </Card>
          </section>
        ))
      )}

      <p className="text-xs text-muted-foreground">
        Balances are cumulative from the ledger start. Income and expense balances are not closed to retained earnings, so they
        show the total since the opening balances — use the statements for a period view. Contra accounts (accumulated depreciation,
        ECL allowance) are shown at their own balance and deducted in the class total.
      </p>

      {canEdit && (
        <AccountFormDialog key={dialog.key} open={dialog.open} account={dialog.account} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
      )}
    </Page>
  );
}

export default function ChartOfAccountsPage() {
  return (
    <Suspense>
      <ChartOfAccountsView />
    </Suspense>
  );
}
