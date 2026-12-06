"use client";

import Image from "next/image";
import { Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import type { CartItem } from "@/lib/data/types";
import { FREE_DELIVERY_FROM, deliveryFeeFor } from "@/components/commerce/orderMeta";

export function cartTotals(cart: CartItem[]) {
  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const deliveryFee = deliveryFeeFor(subtotal);
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  return { subtotal, deliveryFee, total: subtotal + deliveryFee, count };
}

export function CartLines({
  cart,
  onQuantity,
  editable = true,
}: {
  cart: CartItem[];
  onQuantity?: (productId: string, quantity: number) => void;
  editable?: boolean;
}) {
  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <ShoppingBasket className="size-8" aria-hidden />
        <p className="font-medium text-foreground">Your basket is empty</p>
        <p>Add eggs, milk or produce to get started.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y">
      {cart.map(({ product, quantity }) => (
        <li key={product.id} className="flex gap-3 py-3">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
            <Image src={product.image} alt="" fill sizes="56px" className="object-contain p-1.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{product.name}</p>
              <p className="tabular text-sm font-semibold text-foreground">
                {formatCurrency(product.price * quantity)}
              </p>
            </div>
            <p className="tabular text-xs text-muted-foreground">
              {formatCurrency(product.price)} / {product.unit}
              {!editable && ` × ${quantity}`}
            </p>
            {editable && onQuantity && (
              <div className="mt-1.5 flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`One less ${product.name}`}
                  onClick={() => onQuantity(product.id, quantity - 1)}
                >
                  <Minus aria-hidden />
                </Button>
                <span className="tabular w-9 text-center text-sm font-medium" aria-live="polite">
                  {quantity}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`One more ${product.name}`}
                  disabled={product.stockQuantity !== undefined && quantity >= product.stockQuantity}
                  onClick={() => onQuantity(product.id, quantity + 1)}
                >
                  <Plus aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => onQuantity(product.id, 0)}
                >
                  <Trash2 className="text-danger" aria-hidden />
                </Button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartSummary({ cart }: { cart: CartItem[] }) {
  const { subtotal, deliveryFee, total } = cartTotals(cart);
  if (cart.length === 0) return null;
  return (
    <dl className="space-y-1.5 border-t pt-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="tabular">{formatCurrency(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Delivery</dt>
        <dd className="tabular">{deliveryFee === 0 ? "Free" : formatCurrency(deliveryFee)}</dd>
      </div>
      {deliveryFee > 0 && (
        <p className="text-xs text-muted-foreground">
          Add {formatCurrency(FREE_DELIVERY_FROM - subtotal)} more for free delivery.
        </p>
      )}
      <div className="flex justify-between border-t pt-2 text-base font-semibold text-foreground">
        <dt>Total</dt>
        <dd className="tabular">{formatCurrency(total)}</dd>
      </div>
    </dl>
  );
}
