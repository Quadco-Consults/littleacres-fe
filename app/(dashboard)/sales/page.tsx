"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Bird, CheckCircle2, Clock, Egg, Pencil, Plus, Search, ShoppingCart, Trash2, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { SaleFormDialog, type SaleInput } from "@/components/commerce/SaleFormDialog";
import { MarkPaidDialog, type PaymentInput } from "@/components/commerce/MarkPaidDialog";
import { SALE_PAYMENT_METHOD, SALE_TYPE } from "@/components/commerce/orderMeta";
import { newId, useCollection } from "@/lib/store";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { Sale } from "@/lib/data/types";

type TypeFilter = "ALL" | Sale["type"];
type StatusFilter = "ALL" | Sale["status"];

const TYPE_FILTERS: Record<TypeFilter, string> = { ALL: "All products", EGGS: "Eggs", BIRDS: "Birds" };
const STATUS_FILTERS: Record<StatusFilter, string> = { ALL: "Any status", PAID: "Paid", PENDING: "Pending" };

export default function SalesPage() {
  const [sales, setSales] = useCollection("sales");
  const confirm = useConfirm();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Sale | null>(null);
  const [paying, setPaying] = useState<Sale | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const sorted = useMemo(
    () => [...sales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [sales]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter(
      (s) =>
        (typeFilter === "ALL" || s.type === typeFilter) &&
        (statusFilter === "ALL" || s.status === statusFilter) &&
        (!q || s.customer.toLowerCase().includes(q) || (s.notes ?? "").toLowerCase().includes(q))
    );
  }, [sorted, query, typeFilter, statusFilter]);

  const stats = useMemo(() => {
    let total = 0,
      paid = 0,
      pending = 0,
      paidCount = 0,
      pendingCount = 0,
      crates = 0,
      birds = 0;
    for (const s of sales) {
      total += s.totalAmount;
      if (s.status === "PAID") {
        paid += s.totalAmount;
        paidCount++;
      } else {
        pending += s.totalAmount;
        pendingCount++;
      }
      if (s.type === "EGGS") crates += s.quantity;
      else birds += s.quantity;
    }
    return { total, paid, pending, paidCount, pendingCount, crates, birds };
  }, [sales]);

  const filtersActive = query !== "" || typeFilter !== "ALL" || statusFilter !== "ALL";

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (sale: Sale) => {
    setEditing(sale);
    setFormOpen(true);
  };

  const handleSave = (values: SaleInput) => {
    if (editing) {
      setSales((prev) => prev.map((s) => (s.id === editing.id ? { ...editing, ...values } : s)));
      toast.success("Sale updated");
    } else {
      setSales((prev) => [{ id: newId("sale"), ...values }, ...prev]);
      toast.success("Sale recorded", { description: `${values.customer} · ${formatCurrency(values.totalAmount)}` });
    }
    setFormOpen(false);
  };

  const handleDelete = async (sale: Sale) => {
    const ok = await confirm({
      title: "Delete this sale?",
      description: `${sale.customer} · ${formatDate(sale.date)} · ${formatCurrency(sale.totalAmount)}. This cannot be undone.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setSales((prev) => prev.filter((s) => s.id !== sale.id));
    toast.success("Sale deleted");
  };

  const handlePaid = (sale: Sale, payment: PaymentInput) => {
    const note = payment.reference ? `Payment ref: ${payment.reference}` : "";
    setSales((prev) =>
      prev.map((s) =>
        s.id === sale.id
          ? {
              ...s,
              status: "PAID",
              paymentMethod: payment.paymentMethod,
              notes: [s.notes, note].filter(Boolean).join(" · ") || undefined,
            }
          : s
      )
    );
    setPaying(null);
    toast.success("Payment recorded", { description: `${sale.customer} · ${formatCurrency(sale.totalAmount)}` });
  };

  const clearFilters = () => {
    setQuery("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
  };

  return (
    <Page>
      <PageHeader
        title="Sales"
        description="Egg and bird sales, who bought them and whether they've paid."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden />
            Record sale
          </Button>
        }
      />

      <KpiGrid>
        <KpiCard
          label="Total sales"
          value={formatCurrency(stats.total)}
          icon={ShoppingCart}
          hint={`${formatNumber(sales.length)} transactions`}
        />
        <KpiCard
          label="Paid"
          value={formatCurrency(stats.paid)}
          icon={CheckCircle2}
          tone="info"
          hint={`${formatNumber(stats.paidCount)} sales`}
        />
        <KpiCard
          label="Awaiting payment"
          value={formatCurrency(stats.pending)}
          icon={Clock}
          tone="warning"
          hint={`${formatNumber(stats.pendingCount)} sales`}
        />
        <KpiCard
          label="Eggs sold"
          value={`${formatNumber(stats.crates)} crates`}
          icon={Egg}
          tone="harvest"
          hint={`${formatNumber(stats.birds)} birds sold`}
        />
      </KpiGrid>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer or notes"
            aria-label="Search sales"
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select items={TYPE_FILTERS} value={typeFilter} onValueChange={(v) => v && setTypeFilter(v as TypeFilter)}>
            <SelectTrigger aria-label="Filter by product" className="sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TYPE_FILTERS).map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            items={STATUS_FILTERS}
            value={statusFilter}
            onValueChange={(v) => v && setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger aria-label="Filter by payment status" className="sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_FILTERS).map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {filtersActive && (
          <Button variant="ghost" onClick={clearFilters} className="sm:ml-auto">
            Clear filters
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <Card>
          {sales.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No sales yet"
              description="Record your first egg or bird sale to start tracking revenue."
              action={
                <Button onClick={openCreate}>
                  <Plus aria-hidden />
                  Record sale
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No sales match these filters"
              description="Try a different customer name or clear the filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <>
          {/* Phones: stacked cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((sale) => (
              <li key={sale.id} className="rounded-xl border bg-card p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{sale.customer}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(sale.date)} · {SALE_PAYMENT_METHOD[sale.paymentMethod]}
                    </p>
                  </div>
                  <SaleStatusBadge status={sale.status} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div className="text-sm text-muted-foreground">
                    <SaleTypeLabel sale={sale} />
                    <p className="tabular">
                      {formatNumber(sale.quantity)} × {formatCurrency(sale.unitPrice)}
                    </p>
                  </div>
                  <p className="tabular text-lg font-semibold text-foreground">{formatCurrency(sale.totalAmount)}</p>
                </div>
                <div className="mt-3 flex gap-2 border-t pt-3">
                  {sale.status === "PENDING" && (
                    <Button size="default" className="flex-1" onClick={() => setPaying(sale)}>
                      <Wallet aria-hidden />
                      Mark paid
                    </Button>
                  )}
                  <Button variant="outline" className="flex-1" onClick={() => openEdit(sale)}>
                    <Pencil aria-hidden />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Delete sale to ${sale.customer}`}
                    onClick={() => handleDelete(sale)}
                  >
                    <Trash2 className="text-danger" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* md+: table */}
          <Card className="hidden py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(sale.date)}</TableCell>
                    <TableCell>
                      <SaleTypeLabel sale={sale} />
                    </TableCell>
                    <TableCell className="max-w-56 truncate font-medium">{sale.customer}</TableCell>
                    <TableCell className="tabular text-right">{formatNumber(sale.quantity)}</TableCell>
                    <TableCell className="tabular text-right">{formatCurrency(sale.unitPrice)}</TableCell>
                    <TableCell className="tabular text-right font-semibold">
                      {formatCurrency(sale.totalAmount)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{SALE_PAYMENT_METHOD[sale.paymentMethod]}</TableCell>
                    <TableCell>
                      <SaleStatusBadge status={sale.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {sale.status === "PENDING" && (
                          <Button size="sm" variant="outline" onClick={() => setPaying(sale)}>
                            <Wallet aria-hidden />
                            Mark paid
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit sale to ${sale.customer}`}
                          onClick={() => openEdit(sale)}
                        >
                          <Pencil aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete sale to ${sale.customer}`}
                          onClick={() => handleDelete(sale)}
                        >
                          <Trash2 className="text-danger" aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <SaleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        sale={editing}
        onSave={handleSave}
      />
      <MarkPaidDialog sale={paying} onOpenChange={(open) => !open && setPaying(null)} onConfirm={handlePaid} />
    </Page>
  );
}

function SaleStatusBadge({ status }: { status: Sale["status"] }) {
  return status === "PAID" ? (
    <Badge variant="success">
      <CheckCircle2 aria-hidden />
      Paid
    </Badge>
  ) : (
    <Badge variant="warning">
      <Clock aria-hidden />
      Pending
    </Badge>
  );
}

function SaleTypeLabel({ sale }: { sale: Sale }) {
  const Icon = sale.type === "EGGS" ? Egg : Bird;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
      <Icon className="size-4 text-muted-foreground" aria-hidden />
      {SALE_TYPE[sale.type]}
      <span className="text-muted-foreground">{sale.type === "EGGS" ? "(crates)" : "(birds)"}</span>
    </span>
  );
}
