"use client";

import { useMemo, useState } from "react";
import { parseISO } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, PackagePlus } from "lucide-react";
import { newId, updateDB } from "@/lib/store";
import { formatCurrency, formatDate, formatNumber, toDateKey } from "@/lib/format";
import type { InventoryItem, ProcurementItem } from "@/lib/data/types";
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
import { INVENTORY_CATEGORIES, categoryLabel, parseNum } from "./InventoryDialogs";
import { matchInventoryItem, withStock } from "./stockMath";

type Errors = Record<string, string | undefined>;
const NEW_ITEM = "__new__";

function qty(n: number) {
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
}

/* ------------------------------ Receive ------------------------------ */

function ReceiveForm({
  order,
  inventory,
  onDone,
}: {
  order: ProcurementItem;
  inventory: InventoryItem[];
  onDone: () => void;
}) {
  const match = useMemo(() => matchInventoryItem(order, inventory), [order, inventory]);
  const [received, setReceived] = useState(String(order.quantity));
  const [target, setTarget] = useState(match?.id ?? NEW_ITEM);
  const [unit, setUnit] = useState("units");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const quantity = parseNum(received);
  const targetItem = inventory.find((i) => i.id === target);
  const short = Number.isFinite(quantity) ? order.quantity - quantity : 0;

  const save = () => {
    const next: Errors = {};
    if (!Number.isFinite(quantity) || quantity <= 0) next.received = "Enter the quantity received";
    if (target === NEW_ITEM && !unit.trim()) next.unit = "Enter a unit, e.g. bags";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    const now = new Date();
    const deliveryNote = [
      short > 0 ? `Partial delivery: ${qty(quantity)} of ${qty(order.quantity)} received` : "",
      notes.trim(),
    ]
      .filter(Boolean)
      .join(". ");
    let stockAfter = 0;
    let itemName = order.item;
    let itemUnit = unit.trim();

    // One write: the order and the stock it delivers change together.
    updateDB((db) => {
      const existing = target === NEW_ITEM ? undefined : db.inventory.find((i) => i.id === target);
      let inventory: InventoryItem[];
      if (existing) {
        inventory = db.inventory.map((i) => {
          if (i.id !== existing.id) return i;
          const n = withStock(i, i.currentStock + quantity, {
            unitCost: order.unitPrice || i.unitCost,
            supplier: order.supplier || i.supplier,
            lastRestocked: now,
          });
          stockAfter = n.currentStock;
          itemName = n.item;
          itemUnit = n.unit;
          return n;
        });
      } else {
        const created = withStock(
          {
            id: newId("inv"),
            item: order.item,
            category: order.category,
            currentStock: 0,
            unit: unit.trim(),
            reorderLevel: 0,
            unitCost: order.unitPrice,
            totalValue: 0,
            lastRestocked: now,
            supplier: order.supplier,
          },
          quantity
        );
        stockAfter = created.currentStock;
        inventory = [...db.inventory, created];
      }
      return {
        ...db,
        inventory,
        procurement: db.procurement.map((p) =>
          p.id === order.id
            ? {
                ...p,
                status: "DELIVERED" as const,
                notes: [p.notes, deliveryNote].filter(Boolean).join(" · ") || undefined,
              }
            : p
        ),
      };
    });

    toast.success(`Received ${qty(quantity)} ${itemUnit} — ${itemName} stock now ${qty(stockAfter)}`, {
      description: target === NEW_ITEM ? "New inventory item created. Set its reorder level on the Inventory page." : undefined,
    });
    onDone();
  };

  const options = [
    ...inventory.map((i) => ({ value: i.id, label: `${i.item} (${qty(i.currentStock)} ${i.unit})` })),
    { value: NEW_ITEM, label: `New item: ${order.item}` },
  ];

  return (
    <>
      <DialogHeader>
        <DialogTitle>Receive delivery</DialogTitle>
        <DialogDescription>Confirm what arrived. Stock is added to inventory straight away.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-3 text-sm">
          <div className="col-span-2">
            <dt className="text-muted-foreground">Item</dt>
            <dd className="font-semibold text-foreground">{order.item}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Supplier</dt>
            <dd className="text-foreground">{order.supplier}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ordered</dt>
            <dd className="text-foreground">{formatDate(order.date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Quantity</dt>
            <dd className="tabular font-semibold text-foreground">{qty(order.quantity)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Total</dt>
            <dd className="tabular font-semibold text-foreground">{formatCurrency(order.totalAmount)}</dd>
          </div>
        </dl>

        <Field
          label="Quantity received"
          htmlFor="received-qty"
          required
          error={errors.received}
          hint={quantity > order.quantity ? "More than ordered — check the delivery note" : undefined}
        >
          <Input
            id="received-qty"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={received}
            aria-invalid={!!errors.received}
            onChange={(e) => {
              setReceived(e.target.value);
              setErrors((er) => ({ ...er, received: undefined }));
            }}
          />
        </Field>
        {short > 0 && Number.isFinite(quantity) && quantity > 0 && (
          <p className="flex gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Partial delivery: {qty(short)} short of the order. This is noted on the order.
          </p>
        )}

        <Field
          label="Add to inventory item"
          htmlFor="receive-target"
          required
          hint={
            match
              ? target === match.id
                ? "Matched automatically by name"
                : undefined
              : "No matching item found — a new one will be created"
          }
        >
          <Select value={target} items={options} onValueChange={(v) => v && setTarget(v)}>
            <SelectTrigger id="receive-target">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {target === NEW_ITEM && (
          <Field label="Unit for the new item" htmlFor="receive-unit" required error={errors.unit}>
            <Input id="receive-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="bags, vials, birds" />
          </Field>
        )}
        {targetItem && Number.isFinite(quantity) && quantity > 0 && (
          <p className="tabular flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
            <PackagePlus className="size-4 text-primary" aria-hidden />
            <span className="text-muted-foreground">{targetItem.item}:</span>
            <span>
              {qty(targetItem.currentStock)} {targetItem.unit}
            </span>
            <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
            <span className="font-semibold text-success">
              {qty(targetItem.currentStock + quantity)} {targetItem.unit}
            </span>
          </p>
        )}

        <Field label="Delivery notes" htmlFor="receive-notes">
          <Textarea
            id="receive-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Condition, packaging, driver, waybill no."
          />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save}>Confirm receipt</Button>
      </DialogFooter>
    </>
  );
}

export function ReceiveDialog({
  order,
  inventory,
  onClose,
}: {
  order: ProcurementItem | null;
  inventory: InventoryItem[];
  onClose: () => void;
}) {
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        {order && <ReceiveForm order={order} inventory={inventory} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- New purchase order ---------------------------- */

const PO_CATEGORIES: readonly string[] = INVENTORY_CATEGORIES;

function OrderForm({ inventory, onDone }: { inventory: InventoryItem[]; onDone: () => void }) {
  const [form, setForm] = useState({
    date: toDateKey(),
    category: "FEED",
    item: "",
    supplier: "",
    quantity: "",
    unitPrice: "",
    paymentStatus: "PENDING" as ProcurementItem["paymentStatus"],
    notes: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Picking a known item fills in its category and usual supplier.
      if (key === "item") {
        const known = inventory.find((i) => i.item.toLowerCase() === value.trim().toLowerCase());
        if (known) {
          next.category = known.category;
          if (!f.supplier) next.supplier = known.supplier;
          if (!f.unitPrice) next.unitPrice = String(known.unitCost);
        }
      }
      return next;
    });
    setErrors((er) => ({ ...er, [key]: undefined }));
  };
  const quantity = parseNum(form.quantity);
  const unitPrice = parseNum(form.unitPrice);
  const total = Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0;

  const save = () => {
    const next: Errors = {};
    if (!form.date) next.date = "Pick the order date";
    if (!form.item.trim()) next.item = "Enter what you are buying";
    if (!form.supplier.trim()) next.supplier = "Enter the supplier";
    if (!Number.isFinite(quantity) || quantity <= 0) next.quantity = "Enter a quantity above 0";
    if (!Number.isFinite(unitPrice) || unitPrice < 0) next.unitPrice = "Enter the unit price";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    const order: ProcurementItem = {
      id: newId("proc"),
      date: parseISO(form.date),
      category: form.category,
      item: form.item.trim(),
      supplier: form.supplier.trim(),
      quantity,
      unitPrice,
      totalAmount: quantity * unitPrice,
      status: "PENDING",
      paymentStatus: form.paymentStatus,
      notes: form.notes.trim() || undefined,
    };
    updateDB((db) => ({ ...db, procurement: [order, ...db.procurement] }));
    toast.success(`Order placed: ${qty(quantity)} × ${order.item}`, {
      description: `${formatCurrency(order.totalAmount)} from ${order.supplier}. Mark it received when it arrives.`,
    });
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>New purchase order</DialogTitle>
        <DialogDescription>Record a purchase. Stock is added when you receive it.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Item" htmlFor="po-item" required error={errors.item} className="sm:col-span-2" hint="Pick an existing item to restock it on delivery">
          <Input id="po-item" list="po-items" value={form.item} onChange={set("item")} aria-invalid={!!errors.item} autoFocus />
          <datalist id="po-items">
            {inventory.map((i) => (
              <option key={i.id} value={i.item} />
            ))}
          </datalist>
        </Field>
        <Field label="Category" htmlFor="po-category" required>
          <Select
            value={form.category}
            items={PO_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) }))}
            onValueChange={(v) => v && setForm((f) => ({ ...f, category: v }))}
          >
            <SelectTrigger id="po-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PO_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {categoryLabel(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Order date" htmlFor="po-date" required error={errors.date}>
          <Input id="po-date" type="date" value={form.date} onChange={set("date")} aria-invalid={!!errors.date} />
        </Field>
        <Field label="Supplier" htmlFor="po-supplier" required error={errors.supplier} className="sm:col-span-2">
          <Input id="po-supplier" value={form.supplier} onChange={set("supplier")} aria-invalid={!!errors.supplier} />
        </Field>
        <Field label="Quantity" htmlFor="po-qty" required error={errors.quantity}>
          <Input id="po-qty" type="number" inputMode="decimal" min="0" step="any" value={form.quantity} onChange={set("quantity")} aria-invalid={!!errors.quantity} />
        </Field>
        <Field label="Unit price (₦)" htmlFor="po-price" required error={errors.unitPrice} hint={total > 0 ? `Total ${formatCurrency(total)}` : undefined}>
          <Input id="po-price" type="number" inputMode="decimal" min="0" step="any" value={form.unitPrice} onChange={set("unitPrice")} aria-invalid={!!errors.unitPrice} />
        </Field>
        <Field label="Payment" htmlFor="po-payment" required>
          <Select
            value={form.paymentStatus}
            items={[
              { value: "PENDING", label: "Not paid yet" },
              { value: "PAID", label: "Paid" },
            ]}
            onValueChange={(v) => v && setForm((f) => ({ ...f, paymentStatus: v as ProcurementItem["paymentStatus"] }))}
          >
            <SelectTrigger id="po-payment">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PENDING">Not paid yet</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Notes" htmlFor="po-notes" className="sm:col-span-2">
          <Textarea id="po-notes" rows={2} value={form.notes} onChange={set("notes")} />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save}>Place order</Button>
      </DialogFooter>
    </>
  );
}

export function OrderDialog({
  open,
  inventory,
  onClose,
}: {
  open: boolean;
  inventory: InventoryItem[];
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">{open && <OrderForm inventory={inventory} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}
