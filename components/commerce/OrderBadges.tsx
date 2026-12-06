import { Ban, CheckCircle2, Clock, PackageCheck, Truck, Loader, XCircle, BadgeCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS, PAYMENT_STATUS, type OrderStatus, type PaymentStatus } from "@/components/commerce/orderMeta";

const ORDER_ICON: Record<OrderStatus, LucideIcon> = {
  PENDING: Clock,
  CONFIRMED: BadgeCheck,
  PROCESSING: Loader,
  READY: PackageCheck,
  DELIVERED: Truck,
  CANCELLED: Ban,
};

const PAYMENT_ICON: Record<PaymentStatus, LucideIcon> = {
  PENDING: Clock,
  CONFIRMED: CheckCircle2,
  FAILED: XCircle,
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const Icon = ORDER_ICON[status];
  return (
    <Badge variant={ORDER_STATUS[status].tone}>
      <Icon aria-hidden />
      {ORDER_STATUS[status].label}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const Icon = PAYMENT_ICON[status];
  return (
    <Badge variant={PAYMENT_STATUS[status].tone}>
      <Icon aria-hidden />
      {PAYMENT_STATUS[status].label}
    </Badge>
  );
}
