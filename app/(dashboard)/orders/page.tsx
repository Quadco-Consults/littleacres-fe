"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { CheckCircle2, ChevronRight, ClipboardList, Clock, Plus, Search, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/commerce/OrderBadges";
import { OrderDetailDialog } from "@/components/commerce/OrderDetailDialog";
import { NewOrderDialog, type NewOrderInput } from "@/components/commerce/NewOrderDialog";
import {
  ORDER_STATUS,
  ORDER_STATUS_ORDER,
  PAYMENT_STATUS,
  isOpenOrder,
  newOrderNumber,
  type OrderStatus,
  type PaymentStatus,
} from "@/components/commerce/orderMeta";
import { newId, useCollection, useDB } from "@/lib/store";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { CustomerOrder } from "@/lib/data/types";

type StatusFilter = "ALL" | "OPEN" | OrderStatus;

const STATUS_FILTERS: Record<StatusFilter, string> = {
  ALL: "All orders",
  OPEN: "Open (not delivered)",
  ...(Object.fromEntries(ORDER_STATUS_ORDER.map((s) => [s, ORDER_STATUS[s].label])) as Record<OrderStatus, string>),
};

export default function OrdersPage() {
  const [orders, setOrders] = useCollection("orders");
  const products = useDB((db) => db.products);
  const confirm = useConfirm();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [query, setQuery] = useState("");

  const selected = useMemo(() => orders.find((o) => o.id === selectedId) ?? null, [orders, selectedId]);

  const sorted = useMemo(
    () => [...orders].sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()),
    [orders]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((o) => {
      const statusOk =
        statusFilter === "ALL" ||
        (statusFilter === "OPEN" ? isOpenOrder(o.orderStatus) : o.orderStatus === statusFilter);
      const queryOk =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
      return statusOk && queryOk;
    });
  }, [sorted, statusFilter, query]);

  const stats = useMemo(() => {
    const live = orders.filter((o) => o.orderStatus !== "CANCELLED");
    return {
      total: orders.length,
      needsAction: orders.filter((o) => o.orderStatus === "PENDING").length,
      open: orders.filter((o) => isOpenOrder(o.orderStatus)).length,
      delivered: orders.filter((o) => o.orderStatus === "DELIVERED").length,
      revenue: live.filter((o) => o.paymentStatus === "CONFIRMED").reduce((s, o) => s + o.total, 0),
      unpaid: live.filter((o) => o.paymentStatus === "PENDING").reduce((s, o) => s + o.total, 0),
      unpaidCount: live.filter((o) => o.paymentStatus === "PENDING").length,
    };
  }, [orders]);

  const patch = (id: string, changes: Partial<CustomerOrder>) =>
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...changes } : o)));

  const handleStatusChange = (order: CustomerOrder, status: OrderStatus) => {
    patch(order.id, {
      orderStatus: status,
      deliveryDate: status === "DELIVERED" ? new Date() : order.orderStatus === "DELIVERED" ? undefined : order.deliveryDate,
    });
    toast.success(`${order.orderNumber} · ${ORDER_STATUS[status].label}`);
  };

  const handlePaymentChange = (order: CustomerOrder, status: PaymentStatus) => {
    patch(order.id, { paymentStatus: status });
    toast.success(`${order.orderNumber} · payment ${PAYMENT_STATUS[status].label.toLowerCase()}`);
  };

  const handleCancel = async (order: CustomerOrder) => {
    const ok = await confirm({
      title: `Cancel order ${order.orderNumber}?`,
      description: `${order.customerName} · ${formatCurrency(order.total)}. The order stays on record as cancelled.`,
      confirmLabel: "Cancel order",
      cancelLabel: "Keep order",
      destructive: true,
    });
    if (!ok) return;
    patch(order.id, { orderStatus: "CANCELLED" });
    toast.success(`${order.orderNumber} cancelled`);
  };

  const handleCreate = (input: NewOrderInput) => {
    const order: CustomerOrder = { ...input, id: newId("ord"), orderNumber: newOrderNumber(), orderDate: new Date() };
    setOrders((prev) => [order, ...prev]);
    setCreateOpen(false);
    toast.success(`Order ${order.orderNumber} created`, {
      description: `${order.customerName} · ${formatCurrency(order.total)}`,
    });
  };

  const clearFilters = () => {
    setStatusFilter("ALL");
    setQuery("");
  };

  return (
    <Page>
      <PageHeader
        title="Customer orders"
        description="Orders from the online shop and phone. Confirm, prepare and deliver them here."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden />
            New order
          </Button>
        }
      />

      <KpiGrid>
        <KpiCard
          label="Needs confirming"
          value={formatNumber(stats.needsAction)}
          icon={Clock}
          tone="warning"
          hint={`${formatNumber(stats.open)} open in total`}
        />
        <KpiCard
          label="Delivered"
          value={formatNumber(stats.delivered)}
          icon={CheckCircle2}
          hint={`of ${formatNumber(stats.total)} orders`}
        />
        <KpiCard label="Paid revenue" value={formatCurrency(stats.revenue)} icon={Wallet} tone="info" />
        <KpiCard
          label="Awaiting payment"
          value={formatCurrency(stats.unpaid)}
          icon={ClipboardList}
          tone="harvest"
          hint={`${formatNumber(stats.unpaidCount)} orders`}
        />
      </KpiGrid>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order #, customer or phone"
            aria-label="Search orders"
            className="pl-9"
          />
        </div>
        <Select
          items={STATUS_FILTERS}
          value={statusFilter}
          onValueChange={(v) => v && setStatusFilter(v as StatusFilter)}
        >
          <SelectTrigger aria-label="Filter by status" className="sm:w-56">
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

      {visible.length === 0 ? (
        <Card>
          {orders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No orders yet"
              description="Orders placed on the online shop appear here automatically. You can also log a phone order."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus aria-hidden />
                  New order
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No orders match"
              description="Try another search or status."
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
            {visible.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(order.id)}
                  className="block w-full rounded-xl border bg-card p-4 text-left shadow-xs transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{order.customerName}</p>
                      <p className="tabular text-xs text-muted-foreground">
                        {order.orderNumber} · {formatDate(order.orderDate)}
                      </p>
                    </div>
                    <p className="tabular font-semibold text-foreground">{formatCurrency(order.total)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.orderStatus} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="ml-auto flex items-center text-xs text-muted-foreground">
                      {order.items.length} item{order.items.length === 1 ? "" : "s"}
                      <ChevronRight className="size-4" aria-hidden />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* md+: table */}
          <Card className="hidden py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((order) => (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(order.id)}
                  >
                    <TableCell className="tabular font-medium">{order.orderNumber}</TableCell>
                    <TableCell>
                      <p className="font-medium">{order.customerName}</p>
                      <p className="tabular text-xs text-muted-foreground">{order.customerPhone}</p>
                    </TableCell>
                    <TableCell className="tabular text-right">{formatNumber(order.items.length)}</TableCell>
                    <TableCell className="tabular text-right font-semibold">{formatCurrency(order.total)}</TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.orderStatus} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(order.orderDate)}
                      <p className="text-xs text-muted-foreground">{format(new Date(order.orderDate), "h:mm a")}</p>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(order.id);
                        }}
                      >
                        View
                        <ChevronRight aria-hidden />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <OrderDetailDialog
        order={selected}
        onOpenChange={(open) => !open && setSelectedId(null)}
        onStatusChange={handleStatusChange}
        onPaymentChange={handlePaymentChange}
        onCancelOrder={handleCancel}
      />
      <NewOrderDialog open={createOpen} onOpenChange={setCreateOpen} products={products} onCreate={handleCreate} />
    </Page>
  );
}
