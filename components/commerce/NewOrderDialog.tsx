"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Minus, Package, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/Page";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { CustomerOrder, Product } from "@/lib/data/types";
import {
  ORDER_PAYMENT_METHOD,
  customerSchema,
  deliveryFeeFor,
  normalizePhone,
  type OrderPaymentMethod,
} from "@/components/commerce/orderMeta";

const schema = customerSchema.extend({
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "BANK_TRANSFER", "PAYSTACK"]),
});
type FormValues = z.infer<typeof schema>;

export type NewOrderInput = Omit<CustomerOrder, "id" | "orderNumber" | "orderDate">;

interface Line {
  product: Product;
  quantity: number;
}

const STAFF_PAYMENT_METHODS: Partial<Record<OrderPaymentMethod, string>> = {
  CASH_ON_DELIVERY: ORDER_PAYMENT_METHOD.CASH_ON_DELIVERY,
  BANK_TRANSFER: ORDER_PAYMENT_METHOD.BANK_TRANSFER,
};

export function NewOrderDialog({
  open,
  onOpenChange,
  products,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onCreate: (order: NewOrderInput) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New order</DialogTitle>
          <DialogDescription>Log a phone or walk-in order. It joins the same queue as online orders.</DialogDescription>
        </DialogHeader>
        <NewOrderForm products={products} onCancel={() => onOpenChange(false)} onCreate={onCreate} />
      </DialogContent>
    </Dialog>
  );
}

function NewOrderForm({
  products,
  onCancel,
  onCreate,
}: {
  products: Product[];
  onCancel: () => void;
  onCreate: (order: NewOrderInput) => void;
}) {
  const available = products.filter((p) => p.inStock);
  const productItems = Object.fromEntries(available.map((p) => [p.id, `${p.name} · ${formatCurrency(p.price)}/${p.unit}`]));

  const [lines, setLines] = useState<Line[]>([]);
  const [pick, setPick] = useState<string>("");
  const [qty, setQty] = useState("1");
  const [itemsError, setItemsError] = useState<string>();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryAddress: "",
      notes: "",
      paymentMethod: "CASH_ON_DELIVERY",
    },
  });

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const deliveryFee = deliveryFeeFor(subtotal);

  const addLine = () => {
    const product = available.find((p) => p.id === pick);
    const quantity = Number(qty);
    if (!product) {
      setItemsError("Choose a product to add");
      return;
    }
    if (!(quantity >= 1) || !Number.isInteger(quantity)) {
      setItemsError("Quantity must be a whole number of at least 1");
      return;
    }
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      return existing
        ? prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + quantity } : l))
        : [...prev, { product, quantity }];
    });
    setPick("");
    setQty("1");
    setItemsError(undefined);
  };

  const changeQty = (id: string, delta: number) =>
    setLines((prev) =>
      prev.flatMap((l) => (l.product.id !== id ? [l] : l.quantity + delta <= 0 ? [] : [{ ...l, quantity: l.quantity + delta }]))
    );

  const submit = handleSubmit(
    (values) => {
      if (lines.length === 0) {
        setItemsError("Add at least one product");
        return;
      }
      onCreate({
        customerName: values.customerName,
        customerPhone: normalizePhone(values.customerPhone),
        customerEmail: values.customerEmail || undefined,
        deliveryAddress: values.deliveryAddress,
        notes: values.notes || undefined,
        paymentMethod: values.paymentMethod,
        paymentStatus: "PENDING",
        orderStatus: "PENDING",
        items: lines.map((l) => ({
          productId: l.product.id,
          productName: l.product.name,
          quantity: l.quantity,
          unitPrice: l.product.price,
          total: l.product.price * l.quantity,
        })),
        subtotal,
        deliveryFee,
        total: subtotal + deliveryFee,
      });
    },
    () => {
      if (lines.length === 0) setItemsError("Add at least one product");
    }
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-foreground">Customer</legend>
        <Field label="Full name" htmlFor="no-name" required error={errors.customerName?.message}>
          <Input id="no-name" autoComplete="off" aria-invalid={!!errors.customerName} {...register("customerName")} />
        </Field>
        <Field label="Phone" htmlFor="no-phone" required error={errors.customerPhone?.message}>
          <Input
            id="no-phone"
            type="tel"
            inputMode="tel"
            placeholder="0803 456 7890"
            aria-invalid={!!errors.customerPhone}
            {...register("customerPhone")}
          />
        </Field>
        <Field label="Email" htmlFor="no-email" error={errors.customerEmail?.message}>
          <Input id="no-email" type="email" placeholder="Optional" aria-invalid={!!errors.customerEmail} {...register("customerEmail")} />
        </Field>
        <Field label="Payment" htmlFor="no-pay" required>
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <Select
                items={STAFF_PAYMENT_METHODS}
                value={field.value}
                onValueChange={(v) => v && field.onChange(v)}
              >
                <SelectTrigger id="no-pay">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STAFF_PAYMENT_METHODS).map(([v, label]) => (
                    <SelectItem key={v} value={v}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field
          label="Delivery address"
          htmlFor="no-address"
          required
          error={errors.deliveryAddress?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="no-address"
            rows={2}
            placeholder="Street, area, city"
            aria-invalid={!!errors.deliveryAddress}
            {...register("deliveryAddress")}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-semibold text-foreground">Items</legend>
        <div className="grid grid-cols-[1fr_5.5rem] gap-2 sm:grid-cols-[1fr_6rem_auto]">
          <Select items={productItems} value={pick || null} onValueChange={(v) => setPick(v ?? "")}>
            <SelectTrigger aria-label="Product" className="col-span-2 sm:col-span-1">
              <SelectValue placeholder="Choose a product" />
            </SelectTrigger>
            <SelectContent>
              {available.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {productItems[p.id]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            aria-label="Quantity"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
          <Button type="button" variant="secondary" onClick={addLine}>
            <Plus aria-hidden />
            Add
          </Button>
        </div>
        {itemsError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {itemsError}
          </p>
        )}

        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-6 text-sm text-muted-foreground">
            <Package className="size-6" aria-hidden />
            No items added yet
          </div>
        ) : (
          <ul className="divide-y rounded-lg border">
            {lines.map((l) => (
              <li key={l.product.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{l.product.name}</p>
                  <p className="tabular text-xs text-muted-foreground">
                    {formatCurrency(l.product.price)} × {formatNumber(l.quantity)} ={" "}
                    {formatCurrency(l.product.price * l.quantity)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`One less ${l.product.name}`}
                    onClick={() => changeQty(l.product.id, -1)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <span className="tabular w-8 text-center font-medium">{l.quantity}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`One more ${l.product.name}`}
                    onClick={() => changeQty(l.product.id, 1)}
                  >
                    <Plus aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${l.product.name}`}
                    onClick={() => setLines((prev) => prev.filter((x) => x.product.id !== l.product.id))}
                  >
                    <Trash2 className="text-danger" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {lines.length > 0 && (
          <dl className="space-y-1 rounded-lg bg-muted px-4 py-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="tabular">{deliveryFee === 0 ? "Free" : formatCurrency(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatCurrency(subtotal + deliveryFee)}</dd>
            </div>
          </dl>
        )}
      </fieldset>

      <Field label="Notes" htmlFor="no-notes" error={errors.notes?.message}>
        <Textarea id="no-notes" rows={2} placeholder="Optional: delivery time, gate code…" {...register("notes")} />
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Create order</Button>
      </DialogFooter>
    </form>
  );
}
