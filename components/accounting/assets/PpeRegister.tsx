"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ChevronRight, Layers, Plus, TrendingDown, Wallet } from "lucide-react";
import { EmptyState, KpiCard, KpiGrid } from "@/components/shared/Page";
import { Money } from "@/components/accounting/shared";
import { Reconciliation } from "@/components/accounting/receivables/Reconciliation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDB } from "@/lib/store";
import { formatDate, formatKobo, toDateKey } from "@/lib/format";
import { movements, naturalBalance } from "@/lib/accounting/ledger";
import { accumulatedDepreciation } from "@/lib/accounting/sync";
import type { FixedAsset } from "@/lib/accounting/types";
import { AssetFormDialog } from "./AssetFormDialog";
import { AssetDetailDialog } from "./AssetDetailDialog";
import { PPE_ACCDEP_ACCOUNTS, PPE_COST_ACCOUNTS, STATUS_META, assetRow, formatLife, lastClosedMonth, type AssetRow } from "./assetHelpers";

function StatusBadges({ row }: { row: AssetRow }) {
  const meta = STATUS_META[row.status];
  return (
    <span className="flex flex-wrap gap-1.5">
      <Badge variant={meta.variant}>{meta.label}</Badge>
      {row.fromProcurement && (
        <Badge variant="info" render={<Link href="/procurement" onClick={(e) => e.stopPropagation()} />}>
          From procurement
        </Badge>
      )}
    </span>
  );
}

export function PpeRegister() {
  const ledger = useDB((d) => d.ledger);
  const [showDisposed, setShowDisposed] = useState(false);
  const [form, setForm] = useState<{ open: boolean; asset?: FixedAsset; key: number }>({ open: false, key: 0 });
  const [detailId, setDetailId] = useState<string | null>(null);

  const rows = useMemo(
    () => [...ledger.fixedAssets].sort((a, b) => a.acquisitionDate.localeCompare(b.acquisitionDate)).map((a) => assetRow(a, ledger.accounts)),
    [ledger.fixedAssets, ledger.accounts]
  );
  const inUse = rows.filter((r) => r.status !== "DISPOSED");
  const visible = showDisposed ? rows : inUse;
  const disposedCount = rows.length - inUse.length;

  const totals = inUse.reduce((t, r) => ({ cost: t.cost + r.asset.cost, accDep: t.accDep + r.accDep, carrying: t.carrying + r.carrying }), {
    cost: 0,
    accDep: 0,
    carrying: 0,
  });

  // Reconciliation: register vs ledger at today; depreciation is in the ledger up to the last closed month.
  const recon = useMemo(() => {
    const today = toDateKey();
    const closed = lastClosedMonth();
    const m = movements(ledger.journals, { to: today });
    const bal = (codes: string[]) =>
      codes.reduce((t, code) => {
        const acc = ledger.accounts.find((a) => a.code === code);
        return t + (acc ? naturalBalance(acc, m.get(code)) : 0);
      }, 0);
    const live = ledger.fixedAssets.filter((a) => !a.disposedOn && a.acquisitionDate <= today);
    return {
      ledgerCost: bal(PPE_COST_ACCOUNTS),
      ledgerAccDep: bal(PPE_ACCDEP_ACCOUNTS),
      registerCost: live.reduce((t, a) => t + a.cost, 0),
      registerAccDep: live.reduce((t, a) => t + accumulatedDepreciation(a, closed), 0),
    };
  }, [ledger.journals, ledger.accounts, ledger.fixedAssets]);

  const openAdd = () => setForm((f) => ({ open: true, asset: undefined, key: f.key + 1 }));

  return (
    <div className="space-y-6">
      <KpiGrid>
        <KpiCard label="Cost" value={formatKobo(totals.cost, { decimals: 0 })} icon={Wallet} hint={`${inUse.length} assets held`} />
        <KpiCard label="Accumulated depreciation" value={formatKobo(totals.accDep, { decimals: 0 })} icon={TrendingDown} tone="harvest" hint="to this month" />
        <KpiCard label="Carrying amount" value={formatKobo(totals.carrying, { decimals: 0 })} icon={Building2} tone="info" hint="cost less depreciation" />
        <KpiCard
          label="Fully depreciated"
          value={inUse.filter((r) => r.status === "FULLY_DEPRECIATED").length}
          icon={Layers}
          tone="neutral"
          hint="still in use — review lives"
        />
      </KpiGrid>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
          <Switch checked={showDisposed} onCheckedChange={setShowDisposed} />
          Show disposed ({disposedCount})
        </label>
        <Button onClick={openAdd}>
          <Plus aria-hidden /> Add asset
        </Button>
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title="No assets in the register"
            description="Add land, buildings, equipment and vehicles so depreciation is charged automatically each month."
            action={
              <Button onClick={openAdd}>
                <Plus aria-hidden /> Add asset
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {visible.map((r) => (
              <button
                key={r.asset.id}
                type="button"
                onClick={() => setDetailId(r.asset.id)}
                className="block w-full rounded-xl border bg-card p-4 text-left shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{r.asset.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.category} · {formatDate(r.asset.acquisitionDate)}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Cost</dt>
                    <dd className="tabular font-medium">{formatKobo(r.asset.cost, { decimals: 0 })}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Acc. dep.</dt>
                    <dd className="tabular font-medium">{formatKobo(r.accDep, { decimals: 0 })}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Carrying</dt>
                    <dd className="tabular font-semibold">{formatKobo(r.carrying, { decimals: 0 })}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <StatusBadges row={r} />
                  <span className="text-xs text-muted-foreground">{formatLife(r.asset.usefulLifeMonths)}</span>
                </div>
              </button>
            ))}
            <div className="grid grid-cols-3 gap-2 rounded-xl border bg-muted/50 p-4 text-xs font-semibold">
              <span className="tabular">{formatKobo(totals.cost, { decimals: 0 })}</span>
              <span className="tabular">{formatKobo(totals.accDep, { decimals: 0 })}</span>
              <span className="tabular">{formatKobo(totals.carrying, { decimals: 0 })}</span>
            </div>
          </div>

          <Card className="hidden py-0 md:flex">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Acquired</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead>Useful life</TableHead>
                  <TableHead className="text-right">Residual</TableHead>
                  <TableHead className="text-right">Acc. depreciation</TableHead>
                  <TableHead className="text-right">Carrying amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow key={r.asset.id} className="cursor-pointer" onClick={() => setDetailId(r.asset.id)}>
                    <TableCell className="max-w-56">
                      <button
                        type="button"
                        className="truncate text-left font-medium text-foreground hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailId(r.asset.id);
                        }}
                      >
                        {r.asset.name}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.category}</TableCell>
                    <TableCell>{formatDate(r.asset.acquisitionDate)}</TableCell>
                    <TableCell>
                      <Money kobo={r.asset.cost} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatLife(r.asset.usefulLifeMonths)}</TableCell>
                    <TableCell>
                      <Money kobo={r.asset.residualValue} dashZero tone="muted" />
                    </TableCell>
                    <TableCell>
                      <Money kobo={r.accDep} dashZero />
                    </TableCell>
                    <TableCell>
                      <Money kobo={r.carrying} className="font-medium" />
                    </TableCell>
                    <TableCell>
                      <StatusBadges row={r} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="font-semibold">
                    Total held ({inUse.length})
                  </TableCell>
                  <TableCell>
                    <Money kobo={totals.cost} className="font-semibold" />
                  </TableCell>
                  <TableCell colSpan={2} />
                  <TableCell>
                    <Money kobo={totals.accDep} className="font-semibold" />
                  </TableCell>
                  <TableCell>
                    <Money kobo={totals.carrying} className="font-semibold" />
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </Card>
        </>
      )}

      <Reconciliation
        title="Register vs ledger"
        subledgerLabel="Register"
        rows={[
          {
            label: "Cost",
            subledger: recon.registerCost,
            ledger: recon.ledgerCost,
            ledgerLabel: "1110–1140",
            ledgerHref: "/accounting/accounts",
          },
          {
            label: "Accumulated depreciation (posted to the last closed month)",
            subledger: recon.registerAccDep,
            ledger: recon.ledgerAccDep,
            ledgerLabel: "1151–1153",
            ledgerHref: "/accounting/accounts",
          },
        ]}
        causes={[
          "Depreciation or new procurement assets not yet posted — use Sync now.",
          "An asset added as “Already in the books” whose cost was never posted (no procurement record or opening balance).",
          "Manual journals posted directly to a PPE or accumulated depreciation account.",
          "A register asset’s cost or life was changed after depreciation had been posted for earlier months.",
        ]}
      />

      <AssetFormDialog key={form.key} open={form.open} asset={form.asset} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} />
      <AssetDetailDialog
        assetId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={(asset) => {
          setDetailId(null);
          setForm((f) => ({ open: true, asset, key: f.key + 1 }));
        }}
      />
    </div>
  );
}
