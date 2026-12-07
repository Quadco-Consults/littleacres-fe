"use client";

import { format } from "date-fns";
import { Check, Mail, MapPin, Phone, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/Page";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { CustomerOrder } from "@/lib/data/types";
import {
  NEXT_ORDER_STEP,
  ORDER_PAYMENT_METHOD,
  ORDER_STATUS,
  ORDER_STATUS_ORDER,
  PAYMENT_STATUS,
  isOpenOrder,
  type OrderStatus,
  type PaymentStatus,
} from "@/components/commerce/orderMeta";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/commerce/OrderBadges";

const STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "READY", "DELIVERED"];
const ORDER_STATUS_ITEMS = Object.fromEntries(ORDER_STATUS_ORDER.map((s) => [s, ORDER_STATUS[s].label]));
const PAYMENT_STATUS_ITEMS = Object.fromEntries(
  Object.entries(PAYMENT_STATUS).map(([k, v]) => [k, v.label])
) as Record<PaymentStatus, string>;

interface OrderDetailDialogProps {
  order: CustomerOrder | null;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (order: CustomerOrder, status: OrderStatus) => void;
  onPaymentChange: (order: CustomerOrder, status: PaymentStatus) => void;
  onCancelOrder: (order: CustomerOrder) => void;
}

export function OrderDetailDialog({
  order,
  onOpenChange,
  onStatusChange,
  onPaymentChange,
  onCancelOrder,
}: OrderDetailDialogProps) {
  return (
    <Dialog open={!!order} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {order && (
          <OrderDetail
            order={order}
            onStatusChange={onStatusChange}
            onPaymentChange={onPaymentChange}
            onCancelOrder={onCancelOrder}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function OrderDetail({
  order,
  onStatusChange,
  onPaymentChange,
  onCancelOrder,
  onClose,
}: Omit<OrderDetailDialogProps, "order" | "onOpenChange"> & { order: CustomerOrder; onClose: () => void }) {
  const next = NEXT_ORDER_STEP[order.orderStatus];
  const currentStep = STEPS.indexOf(order.orderStatus);
  const cancelled = order.orderStatus === "CANCELLED";

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2 pr-10">
          <span className="tabular">{order.orderNumber}</span>
          <OrderStatusBadge status={order.orderStatus} />
        </DialogTitle>
        <DialogDescription>
          Placed {formatDate(order.orderDate)} at {format(new Date(order.orderDate), "h:mm a")}
          {order.deliveryDate ? ` · Delivered ${formatDate(order.deliveryDate)}` : ""}
        </DialogDescription>
      </DialogHeader>

      {/* Fulfilment progress */}
      {cancelled ? (
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          This order was cancelled.
        </p>
      ) : (
        <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const done = i <= currentStep;
            return (
              <li key={step} className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full border text-xs font-semibold",
                    done ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground"
                  )}
                  aria-current={i === currentStep ? "step" : undefined}
                >
                  {i < currentStep ? <Check className="size-3.5" aria-hidden /> : i + 1}
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-tight sm:text-xs",
                    done ? "font-medium text-foreground" : "text-muted-foreground"
                  )}
                >
                  {ORDER_STATUS[step].label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {/* Customer */}
      <section className="space-y-2 rounded-lg border p-4">
        <h3 className="font-semibold text-foreground">{order.customerName}</h3>
        <ul className="space-y-1.5 text-sm">
          <li className="flex items-center gap-2">
            <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <a href={`tel:${order.customerPhone.replace(/\s/g, "")}`} className="text-primary underline-offset-4 hover:underline">
              {order.customerPhone}
            </a>
          </li>
          {order.customerEmail && (
            <li className="flex items-center gap-2">
              <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <a href={`mailto:${order.customerEmail}`} className="break-all text-primary underline-offset-4 hover:underline">
                {order.customerEmail}
              </a>
            </li>
          )}
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="text-foreground">{order.deliveryAddress}</span>
          </li>
          {order.notes && (
            <li className="flex items-start gap-2">
              <StickyNote className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="text-muted-foreground">{order.notes}</span>
            </li>
          )}
        </ul>
      </section>

      {/* Items */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">Items</h3>
        <ul className="divide-y rounded-lg border">
          {order.items.map((item, idx) => (
            <li key={`${item.productId}-${idx}`} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{item.productName}</p>
                <p className="tabular text-muted-foreground">
                  {formatNumber(item.quantity)} × {formatCurrency(item.unitPrice)}
                </p>
              </div>
              <p className="tabular font-medium text-foreground">{formatCurrency(item.total)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 px-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular">{formatCurrency(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd className="tabular">{order.deliveryFee === 0 ? "Free" : formatCurrency(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular">{formatCurrency(order.total)}</dd>
          </div>
        </dl>
      </section>

      {/* Payment + manual corrections */}
      <section className="grid gap-4 border-t pt-4 sm:grid-cols-2">
        <Field
          label="Payment"
          htmlFor="order-payment"
          hint={
            <>
              {ORDER_PAYMENT_METHOD[order.paymentMethod]}
              {order.paystackReference ? ` · Ref ${order.paystackReference}` : ""}
            </>
          }
        >
          <Select
            items={PAYMENT_STATUS_ITEMS}
            value={order.paymentStatus}
            onValueChange={(v) => v && v !== order.paymentStatus && onPaymentChange(order, v as PaymentStatus)}
          >
            <SelectTrigger id="order-payment">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PAYMENT_STATUS_ITEMS).map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Order status" htmlFor="order-status" hint="Use to correct a mistake; the buttons below follow the normal flow.">
          <Select
            items={ORDER_STATUS_ITEMS}
            value={order.orderStatus}
            onValueChange={(v) => {
              if (!v || v === order.orderStatus) return;
              if (v === "CANCELLED") onCancelOrder(order);
              else onStatusChange(order, v as OrderStatus);
            }}
          >
            <SelectTrigger id="order-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUS_ORDER.map((s) => (
                <SelectItem key={s} value={s}>
                  {ORDER_STATUS[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <span className="text-xs text-muted-foreground">Currently:</span>
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </section>

      <DialogFooter>
        {isOpenOrder(order.orderStatus) && (
          <Button variant="outline" className="text-danger sm:mr-auto" onClick={() => onCancelOrder(order)}>
            Cancel order
          </Button>
        )}
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        {next && <Button onClick={() => onStatusChange(order, next.to)}>{next.action}</Button>}
      </DialogFooter>
    </>
  );
}
