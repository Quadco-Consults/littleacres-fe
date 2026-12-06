"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  CheckCircle2,
  Clock,
  MoreVertical,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  Wallet,
  CircleDollarSign,
} from "lucide-react";
import { useCollection, useDB } from "@/lib/store";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { ProcurementItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { categoryLabel } from "@/components/stores/InventoryDialogs";
import { OrderDialog, ReceiveDialog } from "@/components/stores/ProcurementDialogs";

type Filter = "ALL" | "PENDING" | "DELIVERED" | "UNPAID";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Awaiting delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "UNPAID", label: "Unpaid" },
];

function DeliveryBadge({ status }: { status: ProcurementItem["status"] }) {
  if (status === "DELIVERED")
    return (
      <Badge variant="success">
        <CheckCircle2 aria-hidden />
        Delivered
      </Badge>
    );
  if (status === "CANCELLED")
    return (
      <Badge variant="neutral">
        <Ban aria-hidden />
        Cancelled
      </Badge>
    );
  return (
    <Badge variant="warning">
      <Clock aria-hidden />
      Awaiting
    </Badge>
  );
}

function PaymentBadge({ status }: { status: ProcurementItem["paymentStatus"] }) {
  return status === "PAID" ? (
    <Badge variant="info">
      <CheckCircle2 aria-hidden />
      Paid
    </Badge>
  ) : (
    <Badge variant="danger">
      <CircleDollarSign aria-hidden />
      Unpaid
    </Badge>
  );
}

function sumOf(items: ProcurementItem[]) {
  return items.reduce((s, p) => s + p.totalAmount, 0);
}

export default function ProcurementPage() {
  const [procurement, setProcurement] = useCollection("procurement");
  const inventory = useDB((db) => db.inventory);
  const confirm = useConfirm();

  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [receiving, setReceiving] = useState<ProcurementItem | null>(null);
  const [ordering, setOrdering] = useState(false);

  const groups = useMemo(() => {
    const active = procurement.filter((p) => p.status !== "CANCELLED");
    return {
      active,
      delivered: active.filter((p) => p.status === "DELIVERED"),
      pending: active.filter((p) => p.status === "PENDING"),
      unpaid: active.filter((p) => p.paymentStatus === "PENDING"),
    };
  }, [procurement]);

  const counts: Record<Filter, number> = {
    ALL: procurement.length,
    PENDING: groups.pending.length,
    DELIVERED: groups.delivered.length,
    UNPAID: groups.unpaid.length,
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return procurement
      .filter((p) => {
        if (filter === "PENDING") return p.status === "PENDING";
        if (filter === "DELIVERED") return p.status === "DELIVERED";
        if (filter === "UNPAID") return p.status !== "CANCELLED" && p.paymentStatus === "PENDING";
        return true;
      })
      .filter((p) => !q || p.item.toLowerCase().includes(q) || p.supplier.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [procurement, filter, search]);

  const togglePayment = (order: ProcurementItem) => {
    const paymentStatus = order.paymentStatus === "PAID" ? "PENDING" : "PAID";
    setProcurement((prev) => prev.map((p) => (p.id === order.id ? { ...p, paymentStatus } : p)));
    toast.success(
      paymentStatus === "PAID"
        ? `${order.item} marked paid (${formatCurrency(order.totalAmount)})`
        : `${order.item} marked unpaid`
    );
  };

  const cancelOrder = async (order: ProcurementItem) => {
    const ok = await confirm({
      title: "Cancel this order?",
      description: `${formatNumber(order.quantity)} × ${order.item} from ${order.supplier} will be marked cancelled. No stock is added.`,
      confirmLabel: "Cancel order",
      cancelLabel: "Keep order",
      destructive: true,
    });
    if (!ok) return;
    setProcurement((prev) => prev.map((p) => (p.id === order.id ? { ...p, status: "CANCELLED" } : p)));
    toast.success(`Order for ${order.item} cancelled`);
  };

  const remove = async (order: ProcurementItem) => {
    const ok = await confirm({
      title: "Delete this order?",
      description:
        order.status === "DELIVERED"
          ? `The record of ${order.item} is removed. Stock already received stays in inventory.`
          : `The record of ${order.item} from ${order.supplier} is removed.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setProcurement((prev) => prev.filter((p) => p.id !== order.id));
    toast.success("Order deleted");
  };

  const actions = (order: ProcurementItem, stretch = false) => (
    <div className={cn("flex items-center justify-end gap-2", stretch && "[&>button:not([aria-label])]:flex-1")}>
      {order.status === "PENDING" && (
        <Button onClick={() => setReceiving(order)}>
          <Truck aria-hidden />
          Receive
        </Button>
      )}
      {order.status !== "CANCELLED" && (
        <Button variant="outline" onClick={() => togglePayment(order)}>
          <Wallet aria-hidden />
          {order.paymentStatus === "PAID" ? "Mark unpaid" : "Mark paid"}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`More actions for ${order.item}`} />}>
          <MoreVertical aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {order.status === "PENDING" && (
            <>
              <DropdownMenuItem onClick={() => cancelOrder(order)}>
                <Ban aria-hidden />
                Cancel order
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => remove(order)}>
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <Page>
      <PageHeader
        title="Procurement"
        description="Purchases of feed, medicine, chicks and supplies. Receiving an order adds it to inventory."
        actions={
          <Button onClick={() => setOrdering(true)}>
            <Plus aria-hidden />
            New order
          </Button>
        }
      />

      <KpiGrid>
        <KpiCard
          label="Total spend"
          value={formatCurrency(sumOf(groups.active))}
          icon={ShoppingBag}
          hint={`${groups.active.length} orders`}
        />
        <KpiCard
          label="Delivered"
          value={formatCurrency(sumOf(groups.delivered))}
          icon={CheckCircle2}
          tone="primary"
          hint={`${groups.delivered.length} received`}
        />
        <KpiCard
          label="Awaiting delivery"
          value={formatCurrency(sumOf(groups.pending))}
          icon={Truck}
          tone={groups.pending.length ? "warning" : "neutral"}
          hint={`${groups.pending.length} orders`}
        />
        <KpiCard
          label="Unpaid"
          value={formatCurrency(sumOf(groups.unpaid))}
          icon={CircleDollarSign}
          tone={groups.unpaid.length ? "danger" : "neutral"}
          hint={`${groups.unpaid.length} invoices due`}
        />
      </KpiGrid>

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Purchase orders</CardTitle>
            <CardDescription>Newest first.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or supplier"
                aria-label="Search orders"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:h-9",
                    filter === f.value
                      ? "border-primary bg-secondary text-primary"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  )}
                >
                  {f.label}
                  <span className="tabular text-xs text-muted-foreground">{counts[f.value]}</span>
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {procurement.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No purchase orders yet"
              description="Record what you buy so deliveries flow straight into inventory."
              action={
                <Button onClick={() => setOrdering(true)}>
                  <Plus aria-hidden />
                  New order
                </Button>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No orders match"
              description="Try another filter or search."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilter("ALL");
                    setSearch("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <ul className="space-y-3 md:hidden">
                {visible.map((p) => (
                  <li key={p.id} className={cn("rounded-xl border bg-card p-4", p.status === "CANCELLED" && "opacity-70")}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{p.item}</p>
                        <p className="text-xs text-muted-foreground">
                          {categoryLabel(p.category)} · {p.supplier} · {formatDate(p.date)}
                        </p>
                      </div>
                      <p className="tabular shrink-0 font-semibold text-foreground">{formatCurrency(p.totalAmount)}</p>
                    </div>
                    <p className="tabular mt-2 text-sm text-muted-foreground">
                      {formatNumber(p.quantity)} × {formatCurrency(p.unitPrice)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <DeliveryBadge status={p.status} />
                      {p.status !== "CANCELLED" && <PaymentBadge status={p.paymentStatus} />}
                    </div>
                    {p.notes && <p className="mt-2 text-xs text-muted-foreground">{p.notes}</p>}
                    <div className="mt-3">{actions(p, true)}</div>
                  </li>
                ))}
              </ul>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="hidden text-right lg:table-cell">Unit price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Delivery</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead className="text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((p) => (
                      <TableRow key={p.id} className={cn(p.status === "CANCELLED" && "opacity-70")}>
                        <TableCell className="whitespace-nowrap">{formatDate(p.date)}</TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{p.item}</p>
                          <p className="text-xs text-muted-foreground">
                            {categoryLabel(p.category)} · {p.supplier}
                          </p>
                        </TableCell>
                        <TableCell className="tabular text-right">{formatNumber(p.quantity)}</TableCell>
                        <TableCell className="tabular hidden text-right lg:table-cell">{formatCurrency(p.unitPrice)}</TableCell>
                        <TableCell className="tabular text-right font-semibold">{formatCurrency(p.totalAmount)}</TableCell>
                        <TableCell>
                          <DeliveryBadge status={p.status} />
                        </TableCell>
                        <TableCell>{p.status !== "CANCELLED" ? <PaymentBadge status={p.paymentStatus} /> : "—"}</TableCell>
                        <TableCell>{actions(p)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ReceiveDialog order={receiving} inventory={inventory} onClose={() => setReceiving(null)} />
      <OrderDialog open={ordering} inventory={inventory} onClose={() => setOrdering(false)} />
    </Page>
  );
}
