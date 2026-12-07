"use client";

import { useState } from "react";
import { parseISO } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { updateDB, newId } from "@/lib/store";
import { formatCurrency, formatNumber, toDateKey } from "@/lib/format";
import type { InventoryItem } from "@/lib/data/types";
import { Field } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { syncValue, withStock } from "./stockMath";

export const INVENTORY_CATEGORIES = ["FEED", "MEDICINE", "SUPPLIES", "EQUIPMENT", "CHICKS", "OTHER"] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  FEED: "Feed",
  MEDICINE: "Medicine",
  SUPPLIES: "Supplies",
  EQUIPMENT: "Equipment",
  CHICKS: "Chicks",
  OTHER: "Other",
};

export function categoryLabel(c: string): string {
  return CATEGORY_LABELS[c] ?? c.charAt(0) + c.slice(1).toLowerCase();
}

/** "" → NaN so required checks catch empty inputs. */
export function parseNum(value: string): number {
  return value.trim() === "" ? NaN : Number(value);
}

type Errors = Record<string, string | undefined>;

function ItemSummary({ item }: { item: InventoryItem }) {
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-3 text-sm">
      <div>
        <dt className="text-muted-foreground">In stock</dt>
        <dd className="tabular font-semibold text-foreground">
          {formatNumber(item.currentStock, Number.isInteger(item.currentStock) ? 0 : 2)} {item.unit}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Reorder at</dt>
        <dd className="tabular font-semibold text-foreground">
          {formatNumber(item.reorderLevel)} {item.unit}
        </dd>
      </div>
    </dl>
  );
}

/* ----------------------------- Record usage ----------------------------- */

function UsageForm({ item, onDone }: { item: InventoryItem; onDone: () => void }) {
  const [qty, setQty] = useState("");
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState<string>();
  const quantity = parseNum(qty);
  const remaining = item.currentStock - (Number.isFinite(quantity) ? quantity : 0);

  const save = () => {
    if (!Number.isFinite(quantity) || quantity <= 0) return setError("Enter a quantity above 0");
    if (quantity > item.currentStock)
      return setError(`Only ${formatNumber(item.currentStock, 2)} ${item.unit} in stock`);
    let after = 0;
    updateDB((db) => ({
      ...db,
      inventory: db.inventory.map((i) => {
        if (i.id !== item.id) return i;
        const next = withStock(i, i.currentStock - quantity);
        after = next.currentStock;
        return next;
      }),
    }));
    toast.success(`Used ${formatNumber(quantity, 2)} ${item.unit} of ${item.item}`, {
      description: `${formatNumber(after, 2)} ${item.unit} left${purpose.trim() ? ` · ${purpose.trim()}` : ""}`,
    });
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Record usage</DialogTitle>
        <DialogDescription>{item.item}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <ItemSummary item={item} />
        <Field
          label={`Quantity used (${item.unit})`}
          htmlFor="usage-qty"
          required
          error={error}
          hint={Number.isFinite(quantity) && quantity > 0 ? `${formatNumber(remaining, 2)} ${item.unit} will remain` : undefined}
        >
          <Input
            id="usage-qty"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={qty}
            aria-invalid={!!error}
            onChange={(e) => {
              setQty(e.target.value);
              setError(undefined);
            }}
            autoFocus
          />
        </Field>
        <Field label="Purpose or batch" htmlFor="usage-purpose">
          <Textarea
            id="usage-purpose"
            rows={2}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="e.g. L-2026-001 vaccination"
          />
        </Field>
        {Number.isFinite(quantity) && quantity > 0 && remaining >= 0 && remaining <= item.reorderLevel && (
          <p className="flex gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Stock will be at or below the reorder level. Plan a restock.
          </p>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save}>Record usage</Button>
      </DialogFooter>
    </>
  );
}

export function UsageDialog({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">{item && <UsageForm item={item} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}

/* -------------------------------- Restock -------------------------------- */

function RestockForm({
  inventory,
  initialItemId,
  onDone,
}: {
  inventory: InventoryItem[];
  initialItemId?: string;
  onDone: () => void;
}) {
  const initial = inventory.find((i) => i.id === initialItemId);
  const [itemId, setItemId] = useState(initial?.id ?? "");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [supplier, setSupplier] = useState(initial?.supplier ?? "");
  const [date, setDate] = useState(toDateKey());
  const [errors, setErrors] = useState<Errors>({});
  const item = inventory.find((i) => i.id === itemId);
  const quantity = parseNum(qty);
  const totalCost = parseNum(cost);

  const save = () => {
    const next: Errors = {};
    if (!item) next.item = "Choose an item";
    if (!Number.isFinite(quantity) || quantity <= 0) next.qty = "Enter a quantity above 0";
    if (cost.trim() && (!Number.isFinite(totalCost) || totalCost < 0)) next.cost = "Enter a valid amount";
    if (!date) next.date = "Pick the date received";
    setErrors(next);
    if (!item || Object.values(next).some(Boolean)) return;

    let after = 0;
    updateDB((db) => ({
      ...db,
      inventory: db.inventory.map((i) => {
        if (i.id !== item.id) return i;
        const unitCost = cost.trim() ? totalCost / quantity : i.unitCost;
        const n = withStock(i, i.currentStock + quantity, {
          unitCost,
          supplier: supplier.trim() || i.supplier,
          lastRestocked: parseISO(date),
        });
        after = n.currentStock;
        return n;
      }),
    }));
    toast.success(`Added ${formatNumber(quantity, 2)} ${item.unit} — ${item.item} stock now ${formatNumber(after, 2)}`);
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Restock item</DialogTitle>
        <DialogDescription>Add received stock to an existing item.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field label="Item" htmlFor="restock-item" required error={errors.item}>
          <Select
            value={itemId}
            items={inventory.map((i) => ({ value: i.id, label: i.item }))}
            onValueChange={(v) => {
              if (!v) return;
              setItemId(v);
              setSupplier(inventory.find((i) => i.id === v)?.supplier ?? "");
              setErrors((e) => ({ ...e, item: undefined }));
            }}
          >
            <SelectTrigger id="restock-item" aria-invalid={!!errors.item}>
              <SelectValue placeholder="Select item" />
            </SelectTrigger>
            <SelectContent>
              {inventory.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {item && <ItemSummary item={item} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={`Quantity${item ? ` (${item.unit})` : ""}`}
            htmlFor="restock-qty"
            required
            error={errors.qty}
            hint={
              item && Number.isFinite(quantity) && quantity > 0
                ? `New stock: ${formatNumber(item.currentStock + quantity, 2)} ${item.unit}`
                : undefined
            }
          >
            <Input
              id="restock-qty"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={qty}
              aria-invalid={!!errors.qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </Field>
          <Field
            label="Total cost (₦)"
            htmlFor="restock-cost"
            error={errors.cost}
            hint={
              Number.isFinite(totalCost) && Number.isFinite(quantity) && quantity > 0
                ? `Unit cost ${formatCurrency(totalCost / quantity, 2)}`
                : "Leave blank to keep the current unit cost"
            }
          >
            <Input
              id="restock-cost"
              type="number"
              inputMode="decimal"
              min="0"
              value={cost}
              aria-invalid={!!errors.cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </Field>
          <Field label="Supplier" htmlFor="restock-supplier">
            <Input id="restock-supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
          </Field>
          <Field label="Date received" htmlFor="restock-date" required error={errors.date}>
            <Input
              id="restock-date"
              type="date"
              value={date}
              max={toDateKey()}
              aria-invalid={!!errors.date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save}>Add to stock</Button>
      </DialogFooter>
    </>
  );
}

export function RestockDialog({
  open,
  itemId,
  inventory,
  onClose,
}: {
  open: boolean;
  itemId?: string;
  inventory: InventoryItem[];
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        {open && <RestockForm inventory={inventory} initialItemId={itemId} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- Add / edit item --------------------------- */

function ItemForm({ item, onDone }: { item: InventoryItem | null; onDone: () => void }) {
  const [form, setForm] = useState({
    item: item?.item ?? "",
    category: item?.category ?? "FEED",
    unit: item?.unit ?? "",
    currentStock: item ? String(item.currentStock) : "",
    reorderLevel: item ? String(item.reorderLevel) : "",
    unitCost: item ? String(item.unitCost) : "",
    supplier: item?.supplier ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };
  const stock = parseNum(form.currentStock);
  const reorder = parseNum(form.reorderLevel);
  const unitCost = parseNum(form.unitCost);
  const stockChanged = item && Number.isFinite(stock) && stock !== item.currentStock;

  const save = () => {
    const next: Errors = {};
    if (!form.item.trim()) next.item = "Enter the item name";
    if (!form.unit.trim()) next.unit = "Enter a unit, e.g. bags";
    if (!Number.isFinite(stock) || stock < 0) next.currentStock = "Enter 0 or more";
    if (!Number.isFinite(reorder) || reorder < 0) next.reorderLevel = "Enter 0 or more";
    if (!Number.isFinite(unitCost) || unitCost < 0) next.unitCost = "Enter 0 or more";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    const values = {
      item: form.item.trim(),
      category: form.category,
      unit: form.unit.trim(),
      currentStock: stock,
      reorderLevel: reorder,
      unitCost,
      supplier: form.supplier.trim(),
    };
    if (item) {
      updateDB((db) => ({
        ...db,
        inventory: db.inventory.map((i) => (i.id === item.id ? syncValue({ ...i, ...values }) : i)),
      }));
      toast.success(
        stockChanged
          ? `${values.item} updated — stock adjusted to ${formatNumber(stock, 2)} ${values.unit}`
          : `${values.item} updated`
      );
    } else {
      const created = syncValue({
        id: newId("inv"),
        ...values,
        totalValue: 0,
        lastRestocked: new Date(),
      });
      updateDB((db) => ({ ...db, inventory: [...db.inventory, created] }));
      toast.success(`${values.item} added to inventory`);
    }
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{item ? "Edit item" : "New inventory item"}</DialogTitle>
        <DialogDescription>
          {item ? "Update details or correct the stock on hand." : "Track a new feed, medicine or supply line."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Item name" htmlFor="item-name" required error={errors.item} className="sm:col-span-2">
          <Input id="item-name" value={form.item} onChange={set("item")} aria-invalid={!!errors.item} autoFocus={!item} />
        </Field>
        <Field label="Category" htmlFor="item-category" required>
          <Select
            value={form.category}
            items={INVENTORY_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) }))}
            onValueChange={(v) => v && setForm((f) => ({ ...f, category: v }))}
          >
            <SelectTrigger id="item-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INVENTORY_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {categoryLabel(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Unit" htmlFor="item-unit" required error={errors.unit}>
          <Input id="item-unit" value={form.unit} onChange={set("unit")} placeholder="bags, vials, pieces" aria-invalid={!!errors.unit} />
        </Field>
        <Field
          label="Stock on hand"
          htmlFor="item-stock"
          required
          error={errors.currentStock}
          hint={stockChanged && item ? `Adjusting from ${formatNumber(item.currentStock, 2)} ${item.unit}` : undefined}
        >
          <Input id="item-stock" type="number" inputMode="decimal" min="0" step="any" value={form.currentStock} onChange={set("currentStock")} aria-invalid={!!errors.currentStock} />
        </Field>
        <Field label="Reorder level" htmlFor="item-reorder" required error={errors.reorderLevel} hint="Alert when stock falls to this">
          <Input id="item-reorder" type="number" inputMode="decimal" min="0" step="any" value={form.reorderLevel} onChange={set("reorderLevel")} aria-invalid={!!errors.reorderLevel} />
        </Field>
        <Field
          label="Unit cost (₦)"
          htmlFor="item-cost"
          required
          error={errors.unitCost}
          hint={Number.isFinite(stock) && Number.isFinite(unitCost) ? `Stock value ${formatCurrency(stock * unitCost)}` : undefined}
        >
          <Input id="item-cost" type="number" inputMode="decimal" min="0" step="any" value={form.unitCost} onChange={set("unitCost")} aria-invalid={!!errors.unitCost} />
        </Field>
        <Field label="Supplier" htmlFor="item-supplier">
          <Input id="item-supplier" value={form.supplier} onChange={set("supplier")} />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save}>{item ? "Save changes" : "Add item"}</Button>
      </DialogFooter>
    </>
  );
}

export function ItemDialog({
  open,
  item,
  onClose,
}: {
  open: boolean;
  item: InventoryItem | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">{open && <ItemForm item={item} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}
