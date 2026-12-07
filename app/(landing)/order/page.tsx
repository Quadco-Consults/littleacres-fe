"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowLeft, Minus, Plus, ShoppingBasket, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/Page";
import {
  CartLines,
  CartSummary,
  cartTotals,
} from "@/components/commerce/ShopCart";
import {
  CheckoutForm,
  type CheckoutValues,
} from "@/components/commerce/CheckoutForm";
import { OrderConfirmation } from "@/components/commerce/OrderConfirmation";
import {
  FREE_DELIVERY_FROM,
  newOrderNumber,
  normalizePhone,
} from "@/components/commerce/orderMeta";
import { newId, useCollection, useDB } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CartItem, CustomerOrder, Product } from "@/lib/data/types";

type Step = "shop" | "checkout" | "done";
type Category = Product["category"];

const CATEGORY_LABEL: Record<Category, string> = {
  EGGS: "Eggs",
  MILK: "Dairy",
  POULTRY: "Poultry",
  VEGETABLES: "Vegetables",
  OTHER: "Other",
};

export default function OrderPage() {
  const products = useDB((db) => db.products);
  const settings = useDB((db) => db.settings);
  const [, setOrders] = useCollection("orders");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [step, setStep] = useState<Step>("shop");
  const [cartOpen, setCartOpen] = useState(false);
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const [placed, setPlaced] = useState<CustomerOrder | null>(null);

  const totals = cartTotals(cart);
  const qtyById = useMemo(
    () => new Map(cart.map((i) => [i.product.id, i.quantity])),
    [cart],
  );

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products],
  );
  const shown = useMemo(
    () =>
      products
        .filter((p) => category === "ALL" || p.category === category)
        .sort((a, b) => Number(b.inStock) - Number(a.inStock)),
    [products, category],
  );

  const setQuantity = (product: Product, quantity: number) => {
    const max = product.stockQuantity ?? Infinity;
    const q = Math.min(quantity, max);
    setCart((prev) => {
      if (q <= 0) return prev.filter((i) => i.product.id !== product.id);
      return prev.some((i) => i.product.id === product.id)
        ? prev.map((i) =>
            i.product.id === product.id ? { ...i, quantity: q } : i,
          )
        : [...prev, { product, quantity: q }];
    });
  };

  const setQuantityById = (productId: string, quantity: number) => {
    const product = cart.find((i) => i.product.id === productId)?.product;
    if (product) setQuantity(product, quantity);
  };

  const add = (product: Product) => {
    setQuantity(product, (qtyById.get(product.id) ?? 0) + 1);
  };

  const goTo = (next: Step) => {
    setStep(next);
    setCartOpen(false);
    window.scrollTo({ top: 0 });
  };

  const placeOrder = (values: CheckoutValues) => {
    if (cart.length === 0) {
      toast.error("Your basket is empty");
      goTo("shop");
      return;
    }
    const { subtotal, deliveryFee, total } = cartTotals(cart);
    const order: CustomerOrder = {
      id: newId("ord"),
      orderNumber: newOrderNumber(),
      customerName: values.customerName,
      customerPhone: normalizePhone(values.customerPhone),
      customerEmail: values.customerEmail || undefined,
      deliveryAddress: values.deliveryAddress,
      notes: values.notes || undefined,
      items: cart.map(({ product, quantity }) => ({
        productId: product.id,
        productName: product.name,
        quantity,
        unitPrice: product.price,
        total: product.price * quantity,
      })),
      subtotal,
      deliveryFee,
      total,
      paymentMethod: values.paymentMethod,
      paymentStatus: "PENDING",
      orderStatus: "PENDING",
      orderDate: new Date(),
    };
    setOrders((prev) => [order, ...prev]);
    setPlaced(order);
    setCart([]);
    goTo("done");
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="relative size-10 shrink-0">
              <Image
                src="/logo.png"
                alt=""
                fill
                sizes="40px"
                className="object-contain"
                priority
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-semibold text-foreground">
                {settings.farmName}
              </span>
              <span className="block text-xs text-muted-foreground">
                Farm shop
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {step === "shop" ? (
              <Button
                variant="outline"
                className="hidden lg:inline-flex"
                disabled={cart.length === 0}
                onClick={() => goTo("checkout")}
              >
                <ShoppingBasket aria-hidden />
                Basket · {formatCurrency(totals.total)}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              render={<Link href="/" />}
              nativeButton={false}
            >
              <ArrowLeft aria-hidden />
              Home
            </Button>
          </div>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10",
          step === "shop" && cart.length > 0 && "pb-28 lg:pb-10",
        )}
      >
        {step === "done" && placed ? (
          <OrderConfirmation
            order={placed}
            settings={settings}
            onContinue={() => goTo("shop")}
          />
        ) : step === "checkout" ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => goTo("shop")}
                className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <ArrowLeft className="size-4" aria-hidden />
                Back to shop
              </button>
              <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
                Checkout
              </h1>
              <CheckoutForm total={totals.total} onSubmit={placeOrder} />
            </div>
            <aside className="order-first lg:order-last">
              <div className="rounded-xl border bg-card p-4 shadow-xs lg:sticky lg:top-24">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-foreground">Your order</h2>
                  <button
                    type="button"
                    onClick={() => goTo("shop")}
                    className="min-h-11 px-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <CartLines cart={cart} editable={false} />
                <CartSummary cart={cart} />
              </div>
            </aside>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-5">
              <div className="space-y-1">
                <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
                  Fresh from the farm
                </h1>
                <p className="text-muted-foreground">
                  Order eggs, milk and produce from {settings.farmName}.
                  Delivery around Kuje and Abuja.
                </p>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Truck className="size-4" aria-hidden />
                  Free delivery on orders over{" "}
                  {formatCurrency(FREE_DELIVERY_FROM)}
                </p>
              </div>

              {categories.length > 1 && (
                <div
                  className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
                  role="group"
                  aria-label="Filter by category"
                >
                  {(["ALL", ...categories] as const).map((c) => (
                    <Button
                      key={c}
                      size="sm"
                      variant={category === c ? "default" : "outline"}
                      aria-pressed={category === c}
                      className="h-9 shrink-0 rounded-full px-4"
                      onClick={() => setCategory(c)}
                    >
                      {c === "ALL" ? "All" : CATEGORY_LABEL[c]}
                    </Button>
                  ))}
                </div>
              )}

              {shown.length === 0 ? (
                <EmptyState
                  icon={ShoppingBasket}
                  title="Nothing here right now"
                  description="Check back soon, or call the farm to ask what's available."
                  className="rounded-xl border bg-card"
                />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                  {shown.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={qtyById.get(product.id) ?? 0}
                      onAdd={() => add(product)}
                      onQuantity={(q) => setQuantity(product, q)}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Desktop basket */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-xl border bg-card p-4 shadow-xs">
                <h2 className="flex items-center gap-2 font-semibold text-foreground">
                  <ShoppingBasket className="size-5" aria-hidden />
                  Your basket
                  {totals.count > 0 && (
                    <Badge variant="secondary">{totals.count}</Badge>
                  )}
                </h2>
                <CartLines cart={cart} onQuantity={setQuantityById} />
                <CartSummary cart={cart} />
                <Button
                  size="lg"
                  className="mt-4 w-full"
                  disabled={cart.length === 0}
                  onClick={() => goTo("checkout")}
                >
                  Checkout
                </Button>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Phones/tablets: sticky basket bar */}
      {step === "shop" && cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <Button
            size="lg"
            className="w-full justify-between"
            onClick={() => setCartOpen(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingBasket aria-hidden />
              View basket
              <Badge variant="secondary" className="tabular">
                {totals.count}
              </Badge>
            </span>
            <span className="tabular">{formatCurrency(totals.total)}</span>
          </Button>
        </div>
      )}

      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your basket</DialogTitle>
            <DialogDescription>
              {totals.count} item{totals.count === 1 ? "" : "s"}
            </DialogDescription>
          </DialogHeader>
          <div>
            <CartLines cart={cart} onQuantity={setQuantityById} />
            <CartSummary cart={cart} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCartOpen(false)}>
              Keep shopping
            </Button>
            <Button
              disabled={cart.length === 0}
              onClick={() => goTo("checkout")}
            >
              Checkout · {formatCurrency(totals.total)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductCard({
  product,
  quantity,
  onAdd,
  onQuantity,
}: {
  product: Product;
  quantity: number;
  onAdd: () => void;
  onQuantity: (q: number) => void;
}) {
  const atMax =
    product.stockQuantity !== undefined && quantity >= product.stockQuantity;
  return (
    <li
      className={cn(
        "flex gap-3 rounded-xl border bg-card p-3 shadow-xs sm:p-4",
        !product.inStock && "opacity-70",
      )}
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24">
        <Image
          src={product.image}
          alt=""
          fill
          sizes="96px"
          className="object-contain p-2"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium text-foreground">{product.name}</h3>
          {!product.inStock && <Badge variant="neutral">Sold out</Badge>}
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {product.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <p className="tabular text-sm">
            <span className="font-semibold text-foreground">
              {formatCurrency(product.price)}
            </span>
            <span className="text-muted-foreground"> / {product.unit}</span>
          </p>
          {!product.inStock ? null : quantity === 0 ? (
            <Button
              size="default"
              onClick={onAdd}
              aria-label={`Add ${product.name} to basket`}
            >
              <Plus aria-hidden />
              Add
            </Button>
          ) : (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label={`One less ${product.name}`}
                onClick={() => onQuantity(quantity - 1)}
              >
                <Minus aria-hidden />
              </Button>
              <span
                className="tabular w-7 text-center text-sm font-semibold"
                aria-live="polite"
              >
                {quantity}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label={`One more ${product.name}`}
                disabled={atMax}
                onClick={() => onQuantity(quantity + 1)}
              >
                <Plus aria-hidden />
              </Button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
