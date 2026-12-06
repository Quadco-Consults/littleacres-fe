"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Banknote, Building2, CreditCard, Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/shared/Page";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { customerSchema } from "@/components/commerce/orderMeta";

export const checkoutSchema = customerSchema.extend({
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "BANK_TRANSFER"], { message: "Choose how you'll pay" }),
});
export type CheckoutValues = z.infer<typeof checkoutSchema>;

const PAYMENT_OPTIONS: {
  value: CheckoutValues["paymentMethod"] | "PAYSTACK";
  label: string;
  hint: string;
  icon: LucideIcon;
  disabled?: boolean;
}[] = [
  {
    value: "CASH_ON_DELIVERY",
    label: "Pay on delivery",
    hint: "Cash or transfer when your order arrives",
    icon: Banknote,
  },
  {
    value: "BANK_TRANSFER",
    label: "Bank transfer",
    hint: "We'll share account details after you order",
    icon: Building2,
  },
  {
    value: "PAYSTACK",
    label: "Pay online with card",
    hint: "Paystack — coming soon",
    icon: CreditCard,
    disabled: true,
  },
];

export function CheckoutForm({
  total,
  onSubmit,
  submitting,
}: {
  total: number;
  onSubmit: (values: CheckoutValues) => void;
  submitting?: boolean;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryAddress: "",
      notes: "",
      paymentMethod: "CASH_ON_DELIVERY",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <fieldset className="space-y-4">
        <legend className="mb-3 text-base font-semibold text-foreground">Your details</legend>
        <Field label="Full name" htmlFor="co-name" required error={errors.customerName?.message}>
          <Input
            id="co-name"
            autoComplete="name"
            placeholder="e.g. Amina Bello"
            aria-invalid={!!errors.customerName}
            {...register("customerName")}
          />
        </Field>
        <Field
          label="Phone number"
          htmlFor="co-phone"
          required
          error={errors.customerPhone?.message}
          hint="We'll call or WhatsApp this number to confirm delivery."
        >
          <Input
            id="co-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 456 7890"
            aria-invalid={!!errors.customerPhone}
            {...register("customerPhone")}
          />
        </Field>
        <Field label="Email" htmlFor="co-email" error={errors.customerEmail?.message} hint="Optional, for a copy of your order.">
          <Input
            id="co-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.customerEmail}
            {...register("customerEmail")}
          />
        </Field>
        <Field label="Delivery address" htmlFor="co-address" required error={errors.deliveryAddress?.message}>
          <Textarea
            id="co-address"
            rows={3}
            autoComplete="street-address"
            placeholder="House number, street, area, e.g. Kuje, Abuja"
            aria-invalid={!!errors.deliveryAddress}
            {...register("deliveryAddress")}
          />
        </Field>
        <Field label="Delivery notes" htmlFor="co-notes" error={errors.notes?.message}>
          <Textarea
            id="co-notes"
            rows={2}
            placeholder="Optional: best time to deliver, landmark…"
            {...register("notes")}
          />
        </Field>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-base font-semibold text-foreground">Payment</legend>
        <Controller
          control={control}
          name="paymentMethod"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Payment method" className="space-y-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const checked = field.value === opt.value;
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-lg border bg-card p-3 transition-colors",
                      opt.disabled
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      checked && "border-primary bg-secondary"
                    )}
                  >
                    <input
                      type="radio"
                      name={field.name}
                      value={opt.value}
                      checked={checked}
                      disabled={opt.disabled}
                      onChange={() => field.onChange(opt.value)}
                      className="size-4 accent-primary"
                    />
                    <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                        {opt.label}
                        {opt.disabled && <Badge variant="neutral">Coming soon</Badge>}
                      </span>
                      <span className="block text-xs text-muted-foreground">{opt.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        />
        {errors.paymentMethod && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.paymentMethod.message}
          </p>
        )}
      </fieldset>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting && <Loader2 className="animate-spin" aria-hidden />}
        Place order · {formatCurrency(total)}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        No payment is taken online. We never ask for card details.
      </p>
    </form>
  );
}
