"use client";

import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Copy, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/format";
import type { CustomerOrder, FarmSettings } from "@/lib/data/types";
import { ORDER_PAYMENT_METHOD } from "@/components/commerce/orderMeta";

export function OrderConfirmation({
  order,
  settings,
  onContinue,
}: {
  order: CustomerOrder;
  settings: Pick<FarmSettings, "farmName" | "farmPhone">;
  onContinue: () => void;
}) {
  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      toast.success("Order number copied");
    } catch {
      toast.error("Couldn't copy. Please write the number down.");
    }
  };

  const steps =
    order.paymentMethod === "BANK_TRANSFER"
      ? [
          `Transfer ${formatCurrency(order.total)} using the details below, with ${order.orderNumber} as the reference.`,
          `We'll call ${order.customerPhone} to confirm payment and agree a delivery time.`,
          "Your order is delivered to the address you gave us.",
        ]
      : [
          `We'll call ${order.customerPhone} shortly to confirm your order and delivery time.`,
          "We prepare your order fresh on the farm.",
          `Pay ${formatCurrency(order.total)} in cash or by transfer when it arrives.`,
        ];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="text-center">
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-8" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">Thank you, order placed</h1>
        <p className="mt-2 text-muted-foreground">
          {formatDate(order.orderDate)} · {ORDER_PAYMENT_METHOD[order.paymentMethod]}
        </p>
      </div>

      <div className="rounded-xl border bg-card p-5 text-center shadow-xs">
        <p className="text-sm text-muted-foreground">Your order number</p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <p className="tabular text-2xl font-semibold tracking-wide text-foreground">{order.orderNumber}</p>
          <Button variant="ghost" size="icon" aria-label="Copy order number" onClick={copyNumber}>
            <Copy aria-hidden />
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Keep this for reference when you contact us.</p>
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-xs">
        <h2 className="mb-3 font-semibold text-foreground">What happens next</h2>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                {i + 1}
              </span>
              <span className="pt-0.5 text-foreground">{s}</span>
            </li>
          ))}
        </ol>

        {order.paymentMethod === "BANK_TRANSFER" && (
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-muted p-4 text-sm">
            <dt className="text-muted-foreground">Account name</dt>
            <dd className="font-medium text-foreground">{settings.farmName}</dd>
            <dt className="text-muted-foreground">Bank / account no.</dt>
            <dd className="text-foreground">Sent to you by phone when we confirm your order</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="tabular font-medium text-foreground">{formatCurrency(order.total)}</dd>
            <dt className="text-muted-foreground">Reference</dt>
            <dd className="tabular font-medium text-foreground">{order.orderNumber}</dd>
          </dl>
        )}
      </section>

      <section className="rounded-xl border bg-card p-5 shadow-xs">
        <h2 className="mb-2 font-semibold text-foreground">Order summary</h2>
        <ul className="divide-y text-sm">
          {order.items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-3 py-2">
              <span className="text-foreground">
                {item.productName} <span className="text-muted-foreground">× {item.quantity}</span>
              </span>
              <span className="tabular">{formatCurrency(item.total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t pt-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd className="tabular">{order.deliveryFee === 0 ? "Free" : formatCurrency(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular">{formatCurrency(order.total)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">Delivering to: {order.deliveryAddress}</p>
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="flex-1" onClick={onContinue}>
          Continue shopping
        </Button>
        {settings.farmPhone && (
          <Button
            variant="outline"
            className="flex-1"
            render={<a href={`tel:${settings.farmPhone.replace(/\s/g, "")}`} />}
            nativeButton={false}
          >
            <Phone aria-hidden />
            Call the farm
          </Button>
        )}
      </div>
      <p className="text-center text-sm">
        <Link href="/" className="text-primary underline-offset-4 hover:underline">
          Back to homepage
        </Link>
      </p>
    </div>
  );
}
