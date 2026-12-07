"use client";

import { useState } from "react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/Page";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Sale } from "@/lib/data/types";
import { SALE_PAYMENT_METHOD } from "@/components/commerce/orderMeta";

export interface PaymentInput {
  paymentMethod: Sale["paymentMethod"];
  reference: string;
}

/** Records full payment for a PENDING sale (the store has no partial payments). */
export function MarkPaidDialog({
  sale,
  onOpenChange,
  onConfirm,
}: {
  sale: Sale | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (sale: Sale, payment: PaymentInput) => void;
}) {
  return (
    <Dialog open={!!sale} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {sale
              ? `${sale.customer} · ${formatDate(sale.date)} · ${formatCurrency(sale.totalAmount)}`
              : null}
          </DialogDescription>
        </DialogHeader>
        {sale && <PaymentForm sale={sale} onCancel={() => onOpenChange(false)} onConfirm={onConfirm} />}
      </DialogContent>
    </Dialog>
  );
}

function PaymentForm({
  sale,
  onCancel,
  onConfirm,
}: {
  sale: Sale;
  onCancel: () => void;
  onConfirm: (sale: Sale, payment: PaymentInput) => void;
}) {
  const [method, setMethod] = useState<Sale["paymentMethod"]>(sale.paymentMethod);
  const [reference, setReference] = useState("");

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm(sale, { paymentMethod: method, reference: reference.trim() });
      }}
    >
      <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3">
        <span className="text-sm text-muted-foreground">Amount received</span>
        <span className="tabular text-xl font-semibold text-foreground">{formatCurrency(sale.totalAmount)}</span>
      </div>
      <Field label="Paid by" htmlFor="pay-method" required>
        <Select
          items={SALE_PAYMENT_METHOD}
          value={method}
          onValueChange={(v) => v && setMethod(v as Sale["paymentMethod"])}
        >
          <SelectTrigger id="pay-method">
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
      <Field label="Reference" htmlFor="pay-ref" hint="Transfer or POS reference, receipt number (optional)">
        <Input
          id="pay-ref"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. TRF-0042"
          autoComplete="off"
        />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Mark as paid</Button>
      </DialogFooter>
    </form>
  );
}
