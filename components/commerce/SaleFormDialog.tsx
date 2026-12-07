"use client";

import { useState } from "react";
import { parseISO } from "date-fns";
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
import { formatCurrency, toDateKey } from "@/lib/format";
import type { Sale } from "@/lib/data/types";
import { SALE_PAYMENT_METHOD, SALE_TYPE } from "@/components/commerce/orderMeta";

export type SaleInput = Omit<Sale, "id">;

interface SaleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sale being edited; null/undefined creates a new one. */
  sale?: Sale | null;
  onSave: (values: SaleInput) => void;
}

export function SaleFormDialog({ open, onOpenChange, sale, onSave }: SaleFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{sale ? "Edit sale" : "Record sale"}</DialogTitle>
          <DialogDescription>
            {sale ? "Update the details of this sale." : "Log an egg or bird sale and how it was paid."}
          </DialogDescription>
        </DialogHeader>
        {/* Content unmounts when closed, so the form state resets on every open. */}
        <SaleForm sale={sale} onCancel={() => onOpenChange(false)} onSave={onSave} />
      </DialogContent>
    </Dialog>
  );
}

type Errors = Partial<Record<"date" | "quantity" | "unitPrice" | "customer", string>>;

function SaleForm({
  sale,
  onCancel,
  onSave,
}: {
  sale?: Sale | null;
  onCancel: () => void;
  onSave: (values: SaleInput) => void;
}) {
  const [form, setForm] = useState({
    date: toDateKey(sale?.date ?? new Date()),
    type: sale?.type ?? ("EGGS" as Sale["type"]),
    quantity: sale ? String(sale.quantity) : "",
    unitPrice: sale ? String(sale.unitPrice) : "",
    customer: sale?.customer ?? "",
    paymentMethod: sale?.paymentMethod ?? ("CASH" as Sale["paymentMethod"]),
    status: sale?.status ?? ("PAID" as Sale["status"]),
    notes: sale?.notes ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const quantity = Number(form.quantity);
  const unitPrice = Number(form.unitPrice);
  const total = quantity > 0 && unitPrice > 0 ? quantity * unitPrice : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!form.date) next.date = "Pick the sale date";
    else if (form.date > toDateKey()) next.date = "Date cannot be in the future";
    if (!(quantity > 0) || !Number.isInteger(quantity)) next.quantity = "Enter a whole number above 0";
    if (!(unitPrice > 0)) next.unitPrice = "Enter a price above ₦0";
    if (!form.customer.trim()) next.customer = "Enter who bought it";
    setErrors(next);
    if (Object.keys(next).length) return;

    onSave({
      date: parseISO(form.date),
      type: form.type,
      quantity,
      unitPrice,
      totalAmount: quantity * unitPrice,
      customer: form.customer.trim(),
      paymentMethod: form.paymentMethod,
      status: form.status,
      notes: form.notes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="sale-date" required error={errors.date}>
          <Input
            id="sale-date"
            type="date"
            max={toDateKey()}
            value={form.date}
            aria-invalid={!!errors.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </Field>
        <Field label="Product" htmlFor="sale-type" required>
          <Select items={SALE_TYPE} value={form.type} onValueChange={(v) => v && set("type", v as Sale["type"])}>
            <SelectTrigger id="sale-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EGGS">Eggs</SelectItem>
              <SelectItem value="BIRDS">Birds</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field
          label={form.type === "EGGS" ? "Quantity (crates)" : "Quantity (birds)"}
          htmlFor="sale-qty"
          required
          error={errors.quantity}
        >
          <Input
            id="sale-qty"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={form.quantity}
            aria-invalid={!!errors.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            placeholder={form.type === "EGGS" ? "e.g. 40" : "e.g. 25"}
          />
        </Field>
        <Field label="Unit price (₦)" htmlFor="sale-price" required error={errors.unitPrice}>
          <Input
            id="sale-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={form.unitPrice}
            aria-invalid={!!errors.unitPrice}
            onChange={(e) => set("unitPrice", e.target.value)}
            placeholder="e.g. 4500"
          />
        </Field>
        <Field label="Customer" htmlFor="sale-customer" required error={errors.customer} className="sm:col-span-2">
          <Input
            id="sale-customer"
            value={form.customer}
            aria-invalid={!!errors.customer}
            onChange={(e) => set("customer", e.target.value)}
            placeholder="e.g. Shoprite Abuja"
            autoComplete="off"
          />
        </Field>
        <Field label="Payment method" htmlFor="sale-method" required>
          <Select
            items={SALE_PAYMENT_METHOD}
            value={form.paymentMethod}
            onValueChange={(v) => v && set("paymentMethod", v as Sale["paymentMethod"])}
          >
            <SelectTrigger id="sale-method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SALE_PAYMENT_METHOD).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Payment status" htmlFor="sale-status" required>
          <Select
            items={{ PAID: "Paid", PENDING: "Pending" }}
            value={form.status}
            onValueChange={(v) => v && set("status", v as Sale["status"])}
          >
            <SelectTrigger id="sale-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Notes" htmlFor="sale-notes" className="sm:col-span-2">
          <Textarea
            id="sale-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Optional"
          />
        </Field>
      </div>

      <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="tabular text-xl font-semibold text-foreground">{formatCurrency(total)}</span>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{sale ? "Save changes" : "Record sale"}</Button>
      </DialogFooter>
    </form>
  );
}
