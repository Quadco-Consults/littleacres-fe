// Shared labels, badge tones and helpers for customer orders and sales.

import { format } from "date-fns";
import { z } from "zod";
import type { CustomerOrder, Sale } from "@/lib/data/types";

export type OrderStatus = CustomerOrder["orderStatus"];
export type PaymentStatus = CustomerOrder["paymentStatus"];
export type OrderPaymentMethod = CustomerOrder["paymentMethod"];
export type BadgeTone = "success" | "warning" | "info" | "danger" | "harvest" | "neutral";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "info" },
  PROCESSING: { label: "Processing", tone: "harvest" },
  READY: { label: "Ready", tone: "info" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
};

export const ORDER_STATUS_ORDER: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY",
  "DELIVERED",
  "CANCELLED",
];

/** The next step in the fulfilment workflow, with the button label that moves an order there. */
export const NEXT_ORDER_STEP: Partial<Record<OrderStatus, { to: OrderStatus; action: string }>> = {
  PENDING: { to: "CONFIRMED", action: "Confirm order" },
  CONFIRMED: { to: "PROCESSING", action: "Start processing" },
  PROCESSING: { to: "READY", action: "Mark ready" },
  READY: { to: "DELIVERED", action: "Mark delivered" },
};

export function isOpenOrder(status: OrderStatus) {
  return status !== "DELIVERED" && status !== "CANCELLED";
}

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Awaiting payment", tone: "warning" },
  CONFIRMED: { label: "Paid", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
};

export const ORDER_PAYMENT_METHOD: Record<OrderPaymentMethod, string> = {
  CASH_ON_DELIVERY: "Pay on delivery",
  BANK_TRANSFER: "Bank transfer",
  PAYSTACK: "Paystack (online)",
};

export const SALE_PAYMENT_METHOD: Record<Sale["paymentMethod"], string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  MOBILE_MONEY: "Mobile money",
  POS: "POS",
};

export const SALE_TYPE: Record<Sale["type"], string> = {
  EGGS: "Eggs",
  BIRDS: "Birds",
};

export const DELIVERY_FEE = 1000;
export const FREE_DELIVERY_FROM = 20000;

export function deliveryFeeFor(subtotal: number) {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
}

/** LA-<yyMMdd>-<4 random digits> */
export function newOrderNumber(on: Date = new Date()) {
  const rand = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `LA-${format(on, "yyMMdd")}-${rand}`;
}

/** Strip spaces, dashes, dots and brackets a customer may type. */
export function normalizePhone(raw: string) {
  return raw.replace(/[\s\-().]/g, "");
}

const NG_PHONE = /^(\+234\d{10}|0\d{10})$/;

export const nigerianPhone = z
  .string()
  .trim()
  .min(1, "Enter a phone number")
  .refine((v) => NG_PHONE.test(normalizePhone(v)), {
    message: "Use +234XXXXXXXXXX or an 11-digit number starting with 0",
  });

export const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === "" || z.email().safeParse(v).success, { message: "Enter a valid email address" });

/** Customer contact block used by the public shop and the staff "new order" form. */
export const customerSchema = z.object({
  customerName: z.string().trim().min(2, "Enter the customer's full name"),
  customerPhone: nigerianPhone,
  customerEmail: optionalEmail,
  deliveryAddress: z.string().trim().min(10, "Enter a full delivery address (street, area, city)"),
  notes: z.string().trim().max(500, "Keep notes under 500 characters"),
});

export type CustomerInput = z.infer<typeof customerSchema>;
