"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ClipboardCheck,
  MoreVertical,
  Package,
  PackagePlus,
  Pencil,
  Pill,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Wallet,
  Minus,
} from "lucide-react";
import { useCollection } from "@/lib/store";
import { lowStockItems } from "@/lib/data/metrics";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { InventoryItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StockLevelBadge } from "@/components/stores/StockBadges";
import { stockLevel } from "@/components/stores/stockMath";
import { ItemDialog, RestockDialog, UsageDialog, categoryLabel } from "@/components/stores/InventoryDialogs";

function qty(n: number) {
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
}

export default function InventoryPage() {
  const [inventory, setInventory] = useCollection("inventory");
  const confirm = useConfirm();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [lowOnly, setLowOnly] = useState(false);

  const [usageItem, setUsageItem] = useState<InventoryItem | null>(null);
  const [restock, setRestock] = useState<{ open: boolean; itemId?: string }>({ open: false });
  const [editing, setEditing] = useState<{ open: boolean; item: InventoryItem | null }>({ open: false, item: null });

  const low = useMemo(
    () => lowStockItems(inventory).sort((a, b) => a.currentStock / (a.reorderLevel || 1) - b.currentStock / (b.reorderLevel || 1)),
    [inventory]
  );
  const lowIds = useMemo(() => new Set(low.map((i) => i.id)), [low]);
  const categories = useMemo(() => Array.from(new Set(inventory.map((i) => i.category))).sort(), [inventory]);

  const totals = useMemo(() => {
    const sum = (cat: string) => inventory.filter((i) => i.category === cat).reduce((s, i) => s + i.currentStock, 0);
    return {
      value: inventory.reduce((s, i) => s + i.totalValue, 0),
      feed: sum("FEED"),
      medicine: sum("MEDICINE"),
    };
  }, [inventory]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory
      .filter((i) => (lowOnly ? lowIds.has(i.id) : true))
      .filter((i) => category === "ALL" || i.category === category)
      .filter((i) => !q || i.item.toLowerCase().includes(q) || i.supplier.toLowerCase().includes(q))
      .sort((a, b) => Number(lowIds.has(b.id)) - Number(lowIds.has(a.id)) || a.item.localeCompare(b.item));
  }, [inventory, lowOnly, lowIds, category, search]);

  const filtersActive = lowOnly || category !== "ALL" || search.trim() !== "";
  const clearFilters = () => {
    setLowOnly(false);
    setCategory("ALL");
    setSearch("");
  };

  const remove = async (item: InventoryItem) => {
    const ok = await confirm({
      title: `Delete ${item.item}?`,
      description: `This removes the item and its ${qty(item.currentStock)} ${item.unit} (${formatCurrency(item.totalValue)}) from inventory. Past stock counts keep their record.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setInventory((prev) => prev.filter((i) => i.id !== item.id));
    toast.success(`${item.item} deleted`);
  };

  const rowActions = (item: InventoryItem, stretch = false) => (
    <div className={cn("flex items-center justify-end gap-2", stretch && "[&>button:not([aria-label])]:flex-1")}>
      <Button variant="outline" onClick={() => setUsageItem(item)} disabled={item.currentStock <= 0}>
        <Minus aria-hidden />
        Use
      </Button>
      <Button variant="outline" onClick={() => setRestock({ open: true, itemId: item.id })}>
        <PackagePlus aria-hidden />
        Restock
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`More actions for ${item.item}`} />}>
          <MoreVertical aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditing({ open: true, item })}>
            <Pencil aria-hidden />
            Edit / adjust stock
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => remove(item)}>
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <Page>
      <PageHeader
        title="Inventory"
        description="Stock levels of feed, medicine and farm supplies."
        meta={
          low.length > 0 ? (
            <Badge variant="warning">
              <AlertTriangle aria-hidden />
              {low.length} low
            </Badge>
          ) : undefined
        }
        actions={
          <>
            <Button variant="outline" render={<Link href="/reconciliation" />} nativeButton={false}>
              <ClipboardCheck aria-hidden />
              Stock count
            </Button>
            <Button variant="outline" onClick={() => setEditing({ open: true, item: null })}>
              <Plus aria-hidden />
              New item
            </Button>
            <Button onClick={() => setRestock({ open: true })} disabled={inventory.length === 0}>
              <PackagePlus aria-hidden />
              Restock
            </Button>
          </>
        }
      />

      <KpiGrid>
        <KpiCard label="Stock value" value={formatCurrency(totals.value)} icon={Wallet} hint={`${inventory.length} items`} />
        <KpiCard
          label="Low stock"
          value={low.length}
          icon={AlertTriangle}
          tone={low.length ? "warning" : "neutral"}
          hint={low.length ? "at or below reorder level" : "all items above reorder level"}
        />
        <KpiCard label="Feed" value={qty(totals.feed)} icon={Package} tone="harvest" hint="bags in store" />
        <KpiCard label="Medicine" value={qty(totals.medicine)} icon={Pill} tone="info" hint="units available" />
      </KpiGrid>

      {low.length > 0 && (
        <Card className="border-warning/40 bg-warning-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="size-5" aria-hidden />
              {low.length} {low.length === 1 ? "item needs" : "items need"} reordering
            </CardTitle>
            <CardDescription>Stock is at or below the reorder level.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {low.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">{item.item}</p>
                      <StockLevelBadge item={item} />
                    </div>
                    <p className="tabular text-sm text-muted-foreground">
                      {qty(item.currentStock)} {item.unit} left · reorder at {qty(item.reorderLevel)}
                    </p>
                  </div>
                  <div className="flex gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
                    <Button variant="outline" render={<Link href="/procurement" />} nativeButton={false}>
                      <ShoppingCart aria-hidden />
                      Order
                    </Button>
                    <Button onClick={() => setRestock({ open: true, itemId: item.id })}>
                      <PackagePlus aria-hidden />
                      Restock
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>All items</CardTitle>
            <CardDescription>Low-stock items are listed first.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or supplier"
                aria-label="Search inventory"
                className="pl-9"
              />
            </div>
            <Select
              value={category}
              items={[{ value: "ALL", label: "All categories" }, ...categories.map((c) => ({ value: c, label: categoryLabel(c) }))]}
              onValueChange={(v) => v && setCategory(v)}
            >
              <SelectTrigger className="w-full sm:w-44" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {categoryLabel(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="button"
              aria-pressed={lowOnly}
              onClick={() => setLowOnly((v) => !v)}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:h-9",
                lowOnly
                  ? "border-warning bg-warning-soft text-warning"
                  : "border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              <AlertTriangle className="size-4" aria-hidden />
              Low stock
              <span className="tabular rounded-full bg-background/70 px-1.5 text-xs">{low.length}</span>
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {inventory.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No inventory items yet"
              description="Add the feed, medicine and supplies you keep in store."
              action={
                <Button onClick={() => setEditing({ open: true, item: null })}>
                  <Plus aria-hidden />
                  New item
                </Button>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Search}
              title={lowOnly && !search && category === "ALL" ? "Nothing is low on stock" : "No items match"}
              description={lowOnly && !search && category === "ALL" ? "Every item is above its reorder level." : "Try a different search or category."}
              action={
                filtersActive ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <ul className="space-y-3 md:hidden">
                {visible.map((item) => {
                  const level = stockLevel(item);
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "rounded-xl border bg-card p-4",
                        level !== "OK" && "border-l-4",
                        level === "LOW" && "border-l-warning",
                        level === "OUT" && "border-l-danger"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{item.item}</p>
                          <p className="text-xs text-muted-foreground">
                            {categoryLabel(item.category)} · {item.supplier || "No supplier"}
                          </p>
                        </div>
                        <StockLevelBadge item={item} />
                      </div>
                      <dl className="tabular mt-3 grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <dt className="text-xs text-muted-foreground">Stock</dt>
                          <dd className="font-semibold text-foreground">
                            {qty(item.currentStock)} {item.unit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">Reorder at</dt>
                          <dd className="text-foreground">{qty(item.reorderLevel)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">Value</dt>
                          <dd className="font-semibold text-foreground">{formatCurrency(item.totalValue)}</dd>
                        </div>
                      </dl>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatCurrency(item.unitCost)} each · restocked {formatDate(item.lastRestocked)}
                      </p>
                      <div className="mt-3">{rowActions(item, true)}</div>
                    </li>
                  );
                })}
              </ul>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                      <TableHead className="text-right">Reorder at</TableHead>
                      <TableHead className="text-right">Unit cost</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead className="hidden lg:table-cell">Last restocked</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((item) => (
                      <TableRow key={item.id} className={cn(lowIds.has(item.id) && "bg-warning-soft/50")}>
                        <TableCell>
                          <p className="font-medium text-foreground">{item.item}</p>
                          <p className="text-xs text-muted-foreground">
                            {categoryLabel(item.category)} · {item.supplier || "No supplier"}
                          </p>
                        </TableCell>
                        <TableCell className="tabular text-right font-medium">
                          {qty(item.currentStock)} {item.unit}
                        </TableCell>
                        <TableCell className="tabular text-right text-muted-foreground">{qty(item.reorderLevel)}</TableCell>
                        <TableCell className="tabular text-right">{formatCurrency(item.unitCost)}</TableCell>
                        <TableCell className="tabular text-right font-semibold">{formatCurrency(item.totalValue)}</TableCell>
                        <TableCell className="hidden text-sm lg:table-cell">{formatDate(item.lastRestocked)}</TableCell>
                        <TableCell>
                          <StockLevelBadge item={item} />
                        </TableCell>
                        <TableCell>
                          {rowActions(item)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <UsageDialog item={usageItem} onClose={() => setUsageItem(null)} />
      <RestockDialog
        open={restock.open}
        itemId={restock.itemId}
        inventory={inventory}
        onClose={() => setRestock({ open: false })}
      />
      <ItemDialog
        open={editing.open}
        item={editing.item}
        onClose={() => setEditing({ open: false, item: null })}
      />
    </Page>
  );
}
