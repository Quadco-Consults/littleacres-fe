"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Bird, Egg, Milk, ShoppingBasket, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDB } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/lib/data/types";

const ICONS: Partial<Record<Product["category"], LucideIcon>> = {
  EGGS: Egg,
  MILK: Milk,
  POULTRY: Bird,
};

function priceLabel(p: Product) {
  return p.unit.startsWith("per ") ? `${formatCurrency(p.price)} ${p.unit}` : `${formatCurrency(p.price)} / ${p.unit}`;
}

/** Live prices from the farm's product list, so the landing page never disagrees with the order page. */
export function ProduceSection() {
  const products = useDB((db) => db.products);
  const featured = useMemo(
    () =>
      products
        .filter((p) => p.category in ICONS)
        .sort((a, b) => Number(b.inStock) - Number(a.inStock))
        .slice(0, 4),
    [products]
  );

  return (
    <section id="produce" aria-labelledby="produce-title" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">From our farm</p>
          <h2 id="produce-title" className="mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            What we produce
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            Eggs from our laying flocks, fresh milk from our cattle, and live birds for homes, restaurants and
            other farms.
          </p>
        </div>

        {featured.length === 0 ? (
          <p className="mt-10 rounded-xl border bg-card p-6 text-muted-foreground">
            Our product list is being updated. Call us for today&apos;s availability.
          </p>
        ) : (
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => {
              const Icon = ICONS[p.category] ?? ShoppingBasket;
              return (
                <li key={p.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-11 items-center justify-center rounded-lg bg-secondary text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {p.inStock ? <Badge variant="success">Available</Badge> : <Badge variant="neutral">Sold out</Badge>}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{p.name}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{p.description}</p>
                  <p className="tabular mt-4 text-base font-semibold text-foreground">{priceLabel(p)}</p>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" render={<Link href="/order" />} nativeButton={false}>
            <ShoppingBasket aria-hidden />
            Order fresh produce
          </Button>
          <p className="text-sm text-muted-foreground">
            Delivery across Kuje and nearby Abuja. Free on orders from {formatCurrency(20000)}.
          </p>
        </div>
      </div>
    </section>
  );
}
