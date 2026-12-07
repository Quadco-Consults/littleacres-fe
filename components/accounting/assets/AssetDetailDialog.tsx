"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import { Field } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Money } from "@/components/accounting/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDB } from "@/lib/store";
import { formatDate, formatKobo, toDateKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ACC } from "@/lib/accounting/chartOfAccounts";
import { isLocked, toKobo } from "@/lib/accounting/ledger";
import { disposeFixedAsset } from "@/lib/accounting/actions";
import { accumulatedDepreciation, depreciationSchedule } from "@/lib/accounting/sync";
import type { FixedAsset } from "@/lib/accounting/types";
import { STATUS_META, assetRow, formatLife, lastClosedMonth } from "./assetHelpers";

const RECEIVING = [
  { value: ACC.BANK, label: "1720 Bank — current account" },
  { value: ACC.CASH, label: "1710 Cash on hand" },
  { value: ACC.POS, label: "1730 POS & mobile money" },
  { value: ACC.AR, label: "1500 Trade receivables (sold on credit)" },
];

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y!, m! - 1, 1).toLocaleDateString("en-NG", { month: "short", year: "numeric" });
}

function DisposeForm({ asset, onDone, onCancel }: { asset: FixedAsset; onDone: () => void; onCancel: () => void }) {
  const settings = useDB((d) => d.ledger.accountingSettings);
  const confirm = useConfirm();
  const [date, setDate] = useState(toDateKey());
  const [proceeds, setProceeds] = useState("0");
  const [account, setAccount] = useState<string>(ACC.BANK);
  const [errors, setErrors] = useState<{ date?: string; proceeds?: string }>({});

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const accDep = validDate ? accumulatedDepreciation(asset, date.slice(0, 7)) : 0;
  const carrying = asset.cost - accDep;
  const proceedsK = toKobo(Number(proceeds) || 0);
  const gain = proceedsK - carrying;

  const submit = async () => {
    const e: typeof errors = {};
    if (!validDate) e.date = "Choose the disposal date";
    else if (date < asset.acquisitionDate) e.date = `Can’t be before acquisition (${formatDate(asset.acquisitionDate)})`;
    else if (date > toDateKey()) e.date = "Can’t be in the future";
    else if (isLocked(date, settings)) e.date = `The period through ${formatDate(settings.lockedThrough ?? "")} is locked`;
    const p = Number(proceeds);
    if (proceeds.trim() === "" || !Number.isFinite(p) || p < 0) e.proceeds = "Enter the sale proceeds (0 if scrapped)";
    setErrors(e);
    if (Object.keys(e).length) return;

    const ok = await confirm({
      title: `Dispose of ${asset.name}?`,
      destructive: true,
      confirmLabel: "Dispose & post",
      description: (
        <span className="block space-y-2">
          <span className="tabular block rounded-md border bg-muted/50 p-2 text-xs text-foreground">
            Cost {formatKobo(asset.cost)}
            <br />
            Accumulated depreciation to {monthLabel(date.slice(0, 7))} ({formatKobo(accDep)})
            <br />
            Carrying amount {formatKobo(carrying)}
            <br />
            Proceeds {formatKobo(proceedsK)}
            <br />
            <strong>
              {gain >= 0 ? "Gain" : "Loss"} on disposal {formatKobo(Math.abs(gain))}
            </strong>{" "}
            → {gain >= 0 ? "4900 Other income" : "6900 Other operating expenses"}
          </span>
          <span className="block">The asset is derecognised (IAS 16.67) and this can only be undone by a reversing journal.</span>
        </span>
      ),
    });
    if (!ok) return;
    try {
      disposeFixedAsset(asset.id, date, p, account);
      toast.success(`${asset.name} disposed`, { description: `${gain >= 0 ? "Gain" : "Loss"} of ${formatKobo(Math.abs(gain))} posted.` });
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not dispose of the asset");
    }
  };

  return (
    <>
      <form
        id="dispose-form"
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <Field label="Disposal date" htmlFor="dp-date" required error={errors.date}>
          <Input
            id="dp-date"
            type="date"
            min={asset.acquisitionDate}
            max={toDateKey()}
            value={date}
            aria-invalid={!!errors.date}
            onChange={(ev) => {
              setDate(ev.target.value);
              setErrors((x) => ({ ...x, date: undefined }));
            }}
          />
        </Field>
        <Field label="Proceeds (₦)" htmlFor="dp-proceeds" required error={errors.proceeds} hint="0 if scrapped or written off.">
          <Input
            id="dp-proceeds"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={proceeds}
            aria-invalid={!!errors.proceeds}
            onChange={(ev) => {
              setProceeds(ev.target.value);
              setErrors((x) => ({ ...x, proceeds: undefined }));
            }}
          />
        </Field>
        <Field label="Received into" className="sm:col-span-2">
          <Select value={account} onValueChange={(v) => v && setAccount(v)}>
            <SelectTrigger aria-label="Received into">
              <SelectValue>{RECEIVING.find((r) => r.value === account)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {RECEIVING.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <dl className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-3 text-sm sm:col-span-2 sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Cost</dt>
            <dd className="tabular">{formatKobo(asset.cost)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Acc. depreciation</dt>
            <dd className="tabular">({formatKobo(accDep)})</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Carrying amount</dt>
            <dd className="tabular font-medium">{formatKobo(carrying)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{gain >= 0 ? "Gain" : "Loss"}</dt>
            <dd className={cn("tabular font-semibold", gain >= 0 ? "text-success" : "text-danger")}>{formatKobo(gain)}</dd>
          </div>
        </dl>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Back
        </Button>
        <Button type="submit" form="dispose-form" variant="destructive">
          Dispose…
        </Button>
      </DialogFooter>
    </>
  );
}

export function AssetDetailDialog({
  assetId,
  onClose,
  onEdit,
}: {
  assetId: string | null;
  onClose: () => void;
  onEdit: (asset: FixedAsset) => void;
}) {
  const ledger = useDB((d) => d.ledger);
  const [mode, setMode] = useState<"view" | "dispose">("view");
  // Keep the last asset on screen during the close animation.
  const [shownId, setShownId] = useState(assetId);
  if (assetId && assetId !== shownId) {
    setShownId(assetId);
    setMode("view");
  }
  const asset = ledger.fixedAssets.find((a) => a.id === shownId);
  const startMonth = ledger.accountingSettings.ledgerStartDate.slice(0, 7);
  const closed = lastClosedMonth();

  const schedule = useMemo(() => {
    if (!asset) return [];
    let acc = 0;
    return depreciationSchedule(asset, "9999-12").map((r) => {
      acc += r.amount;
      return { ...r, accumulated: acc, carrying: asset.cost - acc };
    });
  }, [asset]);

  const row = asset ? assetRow(asset, ledger.accounts) : null;
  const meta = row ? STATUS_META[row.status] : null;

  return (
    <Dialog open={!!assetId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        {asset && row && meta && (
          <>
            <DialogHeader>
              <DialogTitle>{mode === "dispose" ? `Dispose of ${asset.name}` : asset.name}</DialogTitle>
              <DialogDescription>
                {row.category} · acquired {formatDate(asset.acquisitionDate)}
                {asset.notes ? ` · ${asset.notes}` : ""}
              </DialogDescription>
            </DialogHeader>

            {mode === "dispose" ? (
              <DisposeForm asset={asset} onDone={onClose} onCancel={() => setMode("view")} />
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={meta.variant}>
                    {meta.label}
                    {asset.disposedOn ? ` ${formatDate(asset.disposedOn)}` : ""}
                  </Badge>
                  {row.fromProcurement && (
                    <Badge variant="info" render={<Link href="/procurement" />}>
                      From procurement <ArrowUpRight aria-hidden />
                    </Badge>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  {[
                    ["Cost", formatKobo(asset.cost)],
                    ["Residual value", formatKobo(asset.residualValue)],
                    ["Useful life", formatLife(asset.usefulLifeMonths)],
                    ["Monthly charge", schedule[0] ? formatKobo(schedule[0].amount) : "–"],
                    ["Accumulated depreciation", formatKobo(row.accDep)],
                    ["Carrying amount", formatKobo(row.carrying)],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg border p-2.5">
                      <dt className="text-xs text-muted-foreground">{k}</dt>
                      <dd className="tabular font-medium text-foreground">{v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold">Depreciation schedule</h3>
                    <p className="text-xs text-muted-foreground">Straight line · posted at each month end · last closed month {monthLabel(closed)}</p>
                  </div>
                  {schedule.length === 0 ? (
                    <p className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
                      {asset.usefulLifeMonths <= 0 ? "Not depreciated — land has an unlimited useful life (IAS 16.58)." : "Nothing to depreciate."}
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-auto rounded-lg border">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                          <tr className="border-b">
                            <th className="px-3 py-2 text-left font-medium">Month</th>
                            <th className="px-3 py-2 text-right font-medium">Charge</th>
                            <th className="px-3 py-2 text-right font-medium">Accumulated</th>
                            <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Carrying</th>
                            <th className="px-3 py-2 text-left font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {schedule.map((r) => {
                            const inOpening = r.month <= startMonth;
                            const posted = !inOpening && r.month <= closed;
                            return (
                              <tr key={r.month} className={cn("border-b last:border-0", (posted || inOpening) && "bg-muted/50")}>
                                <td className="px-3 py-1.5">{monthLabel(r.month)}</td>
                                <td className="px-3 py-1.5">
                                  <Money kobo={r.amount} />
                                </td>
                                <td className="px-3 py-1.5">
                                  <Money kobo={r.accumulated} />
                                </td>
                                <td className="hidden px-3 py-1.5 sm:table-cell">
                                  <Money kobo={r.carrying} />
                                </td>
                                <td className="px-3 py-1.5 text-xs">
                                  {inOpening ? (
                                    <span className="text-muted-foreground">In opening balance</span>
                                  ) : posted ? (
                                    <span className="font-medium text-success">Posted</span>
                                  ) : (
                                    <span className="text-muted-foreground">Scheduled</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <DialogFooter>
                  {!asset.disposedOn && (
                    <>
                      <Button variant="outline" onClick={() => setMode("dispose")}>
                        <Trash2 aria-hidden /> Dispose
                      </Button>
                      <Button variant="outline" onClick={() => onEdit(asset)}>
                        <Pencil aria-hidden /> Edit
                      </Button>
                    </>
                  )}
                  <Button onClick={onClose}>Close</Button>
                </DialogFooter>
              </>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
