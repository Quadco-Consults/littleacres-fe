"use client";

import { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { Page, PageHeader, Field } from "@/components/shared/Page";
import { accountHref } from "@/components/accounting/shared";
import { AgeingSummary } from "@/components/accounting/receivables/AgeingSummary";
import { OpenItemsList } from "@/components/accounting/receivables/OpenItemsList";
import { Reconciliation } from "@/components/accounting/receivables/Reconciliation";
import { EclPanel } from "@/components/accounting/receivables/EclPanel";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDB } from "@/lib/store";
import { formatDate, toDateKey } from "@/lib/format";
import { ACC } from "@/lib/accounting/chartOfAccounts";
import { movements, naturalBalance } from "@/lib/accounting/ledger";
import { openPayables, openReceivables } from "@/lib/accounting/valuation";

type Tab = "AR" | "AP";

export default function ReceivablesPage() {
  const db = useDB((d) => d);
  const [tab, setTab] = useState<Tab>("AR");
  const [asOf, setAsOf] = useState(toDateKey());
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? asOf : toDateKey();

  const receivables = useMemo(() => openReceivables(db, date), [db, date]);
  const payables = useMemo(() => openPayables(db, date), [db, date]);

  const balances = useMemo(() => {
    const m = movements(db.ledger.journals, { to: date });
    const bal = (code: string) => {
      const acc = db.ledger.accounts.find((a) => a.code === code);
      return acc ? naturalBalance(acc, m.get(code)) : 0;
    };
    return { ar: bal(ACC.AR), ap: bal(ACC.AP) };
  }, [db.ledger.journals, db.ledger.accounts, date]);

  const lockedThrough = db.ledger.accountingSettings.lockedThrough;
  const sum = (xs: { amount: number }[]) => xs.reduce((t, i) => t + i.amount, 0);

  return (
    <Page>
      <PageHeader
        title="Receivables & payables"
        description="Who owes the farm, whom the farm owes, how long it has been outstanding — reconciled to the ledger."
        meta={
          lockedThrough ? (
            <Badge variant="neutral">
              <Lock aria-hidden /> Locked through {formatDate(lockedThrough)}
            </Badge>
          ) : undefined
        }
        actions={
          <Field label="As at" htmlFor="as-of" className="min-w-44">
            <Input id="as-of" type="date" value={asOf} max="9999-12-31" onChange={(e) => setAsOf(e.target.value)} />
          </Field>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="gap-6">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="AR">Receivables</TabsTrigger>
          <TabsTrigger value="AP">Payables</TabsTrigger>
        </TabsList>

        <TabsContent value="AR" className="space-y-6">
          <AgeingSummary items={receivables} noun="receivables" />
          <Reconciliation
            title="Reconciliation to the ledger"
            subledgerLabel="Open items"
            rows={[
              {
                label: "Trade receivables",
                subledger: sum(receivables),
                ledger: balances.ar,
                ledgerLabel: "1500 Trade receivables",
                ledgerHref: accountHref(ACC.AR),
              },
            ]}
            causes={[
              "Recent sales, orders or receipts not yet posted — use Sync now.",
              "Opening balances or manual journals posted to 1500 that are not individual sales or orders.",
              "Part-payments recorded against a sale or order that is still marked unpaid.",
              "Items dated after the “as at” date in one record but not the other.",
            ]}
          />
          <OpenItemsList
            items={receivables}
            partyLabel="Customer"
            emptyTitle="No open receivables"
            emptyDescription={`Every sale and delivered order up to ${formatDate(date)} has been paid.`}
          />
          <EclPanel asOf={date} items={receivables} />
        </TabsContent>

        <TabsContent value="AP" className="space-y-6">
          <AgeingSummary items={payables} noun="payables" />
          <Reconciliation
            title="Reconciliation to the ledger"
            subledgerLabel="Open items"
            rows={[
              {
                label: "Trade payables",
                subledger: sum(payables),
                ledger: balances.ap,
                ledgerLabel: "2100 Trade payables",
                ledgerHref: accountHref(ACC.AP),
              },
            ]}
            causes={[
              "Recent purchases or supplier payments not yet posted — use Sync now.",
              "Opening balances or manual journals posted to 2100 (e.g. assets bought on credit) that are not procurement records.",
              "Part-payments to a supplier on a purchase still marked unpaid.",
              "Purchases not yet delivered: these are excluded from open items.",
            ]}
          />
          <OpenItemsList
            items={payables}
            partyLabel="Supplier"
            emptyTitle="No open payables"
            emptyDescription={`Every delivered purchase up to ${formatDate(date)} has been paid.`}
          />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
