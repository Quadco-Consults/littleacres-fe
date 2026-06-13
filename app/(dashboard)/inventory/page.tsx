"use client";

import { useState } from "react";
import { format } from "date-fns";
import { mockInventory, formatCurrency, formatDate } from "@/lib/mockData";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Warehouse,
  Plus,
  Package,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Minus,
  CheckCircle,
} from "lucide-react";

interface InventoryItem {
  id: string;
  item: string;
  category: string;
  currentStock: number;
  unit: string;
  reorderLevel: number;
  unitCost: number;
  totalValue: number;
  supplier: string;
  lastRestocked: Date;
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>(mockInventory);
  const [usageItem, setUsageItem] = useState<InventoryItem | null>(null);
  const [usageQuantity, setUsageQuantity] = useState(0);
  const [usagePurpose, setUsagePurpose] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addStockDialogOpen, setAddStockDialogOpen] = useState(false);

  // Add stock form state
  const [addStockForm, setAddStockForm] = useState({
    itemId: "",
    quantity: "",
    cost: "",
    supplier: "",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const handleRecordUsage = (item: InventoryItem) => {
    setUsageItem(item);
    setUsageQuantity(0);
    setUsagePurpose("");
    setDialogOpen(true);
  };

  const confirmUsage = () => {
    if (!usageItem || usageQuantity <= 0) return;

    // Update inventory stock
    setInventory(
      inventory.map((item) =>
        item.id === usageItem.id
          ? {
              ...item,
              currentStock: item.currentStock - usageQuantity,
              totalValue: (item.currentStock - usageQuantity) * item.unitCost,
            }
          : item
      )
    );

    console.log("Recorded usage:", {
      item: usageItem.item,
      quantity: usageQuantity,
      purpose: usagePurpose,
      remainingStock: usageItem.currentStock - usageQuantity,
    });

    setDialogOpen(false);
    setUsageItem(null);
  };

  // Handle add stock
  const handleAddStock = () => {
    if (!addStockForm.itemId || !addStockForm.quantity) return;

    const item = inventory.find((i) => i.id === addStockForm.itemId);
    if (!item) return;

    const quantityToAdd = parseFloat(addStockForm.quantity);
    const costPerUnit = addStockForm.cost ? parseFloat(addStockForm.cost) / quantityToAdd : item.unitCost;

    // Update inventory
    setInventory(
      inventory.map((i) =>
        i.id === addStockForm.itemId
          ? {
              ...i,
              currentStock: i.currentStock + quantityToAdd,
              unitCost: costPerUnit,
              totalValue: (i.currentStock + quantityToAdd) * costPerUnit,
              supplier: addStockForm.supplier || i.supplier,
              lastRestocked: new Date(addStockForm.date),
            }
          : i
      )
    );

    console.log("Added stock:", {
      item: item.item,
      quantity: quantityToAdd,
      cost: addStockForm.cost,
      supplier: addStockForm.supplier,
      date: addStockForm.date,
    });

    setAddStockDialogOpen(false);
    setAddStockForm({
      itemId: "",
      quantity: "",
      cost: "",
      supplier: "",
      date: format(new Date(), "yyyy-MM-dd"),
    });
  };
  // Calculate summary stats
  const totalValue = inventory.reduce(
    (sum, item) => sum + item.totalValue,
    0
  );
  const lowStockItems = inventory.filter(
    (item) => item.currentStock <= item.reorderLevel
  );
  const feedItems = inventory.filter((item) => item.category === "FEED");
  const medicineItems = inventory.filter(
    (item) => item.category === "MEDICINE"
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight">
              Inventory Management
            </h1>
            <p className="text-muted-foreground text-base">
              Track stock levels of feed, medicine, and farm supplies
            </p>
          </div>
          <Button className="gap-2" onClick={() => setAddStockDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Stock
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Inventory Value
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(totalValue)}
              </div>
              <p className="text-xs text-muted-foreground">
                {mockInventory.length} items in stock
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Low Stock Alerts
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-red-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{lowStockItems.length}</div>
              <p className="text-xs text-muted-foreground">
                items need reordering
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Feed Stock
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Package className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {feedItems.reduce((sum, item) => sum + item.currentStock, 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                bags in warehouse
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Medicine Stock
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Warehouse className="h-4 w-4 text-blue-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {medicineItems.reduce((sum, item) => sum + item.currentStock, 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                units available
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Low Stock Alerts */}
        {lowStockItems.length > 0 && (
          <Card className="border-2 border-amber-200 bg-amber-50/50">
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                </div>
                <div>
                  <CardTitle className="text-lg text-amber-900">
                    Low Stock Alerts
                  </CardTitle>
                  <CardDescription className="text-sm text-amber-700">
                    {lowStockItems.length} items below reorder level
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {lowStockItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-white"
                  >
                    <div className="flex items-center gap-3">
                      <TrendingDown className="h-5 w-5 text-red-600" />
                      <div>
                        <p className="font-medium">{item.item}</p>
                        <p className="text-sm text-muted-foreground">
                          Current: {item.currentStock} {item.unit} | Reorder at:{" "}
                          {item.reorderLevel} {item.unit}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline">
                      Reorder
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Inventory Table */}
        <Card className="border">
          <CardHeader>
            <CardTitle className="text-lg">All Inventory Items</CardTitle>
            <CardDescription className="text-sm">
              Complete stock list with values and reorder levels
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Reorder Level</TableHead>
                    <TableHead className="text-right">Unit Cost</TableHead>
                    <TableHead className="text-right">Total Value</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Last Restocked</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.map((item) => {
                    const isLowStock = item.currentStock <= item.reorderLevel;
                    const stockPercentage =
                      (item.currentStock / (item.reorderLevel * 2)) * 100;

                    return (
                      <TableRow
                        key={item.id}
                        className="hover:bg-muted/50"
                      >
                        <TableCell className="font-medium">
                          {item.item}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {item.currentStock.toLocaleString()} {item.unit}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {item.reorderLevel} {item.unit}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item.unitCost)}
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatCurrency(item.totalValue)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {item.supplier}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(item.lastRestocked)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={isLowStock ? "destructive" : "default"}
                            className={
                              isLowStock
                                ? ""
                                : stockPercentage > 70
                                ? "bg-green-100 text-green-700 hover:bg-green-100"
                                : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                            }
                          >
                            {isLowStock
                              ? "Low Stock"
                              : stockPercentage > 70
                              ? "Good"
                              : "Fair"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRecordUsage(item)}
                            disabled={item.currentStock <= 0}
                            className="gap-1"
                          >
                            <Minus className="h-3 w-3" />
                            Use
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Record Usage Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Minus className="h-5 w-5 text-blue-600" />
                Record Item Usage
              </DialogTitle>
              <DialogDescription>
                Record consumption or usage of inventory items
              </DialogDescription>
            </DialogHeader>

            {usageItem && (
              <div className="space-y-6">
                {/* Item Details */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Item</div>
                    <div className="font-medium">{usageItem.item}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Category</div>
                    <div className="font-medium">{usageItem.category}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Current Stock</div>
                    <div className="font-medium text-lg">
                      {usageItem.currentStock} {usageItem.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Reorder Level</div>
                    <div className="font-medium">
                      {usageItem.reorderLevel} {usageItem.unit}
                    </div>
                  </div>
                </div>

                {/* Usage Quantity */}
                <div className="space-y-2">
                  <Label htmlFor="usage-quantity">Quantity Used</Label>
                  <div className="flex gap-2">
                    <Input
                      id="usage-quantity"
                      type="number"
                      min="0"
                      max={usageItem.currentStock}
                      step="0.1"
                      value={usageQuantity || ""}
                      onChange={(e) => setUsageQuantity(parseFloat(e.target.value) || 0)}
                      placeholder="Enter quantity"
                      className="flex-1"
                    />
                    <div className="flex items-center px-3 border rounded-md bg-muted min-w-[60px]">
                      <span className="text-sm text-muted-foreground">{usageItem.unit}</span>
                    </div>
                  </div>
                  {usageQuantity > usageItem.currentStock && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Cannot use more than available stock
                    </p>
                  )}
                  {usageQuantity > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Remaining stock: {usageItem.currentStock - usageQuantity} {usageItem.unit}
                    </p>
                  )}
                </div>

                {/* Purpose */}
                <div className="space-y-2">
                  <Label htmlFor="usage-purpose">Purpose / Batch (Optional)</Label>
                  <Textarea
                    id="usage-purpose"
                    value={usagePurpose}
                    onChange={(e) => setUsagePurpose(e.target.value)}
                    placeholder="e.g., L-2026-001 vaccination, equipment maintenance, etc."
                    rows={2}
                  />
                </div>

                {/* Low Stock Warning */}
                {usageItem.currentStock - usageQuantity <= usageItem.reorderLevel && usageQuantity > 0 && (
                  <div className="flex gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                    <div className="text-sm text-amber-900">
                      <p className="font-medium">Low Stock Warning</p>
                      <p className="text-amber-700">
                        After this usage, stock will be at or below reorder level. Consider reordering soon.
                      </p>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    This will deduct {usageQuantity} {usageItem.unit} from inventory
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={confirmUsage}
                      disabled={usageQuantity <= 0 || usageQuantity > usageItem.currentStock}
                      className="gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Confirm Usage
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Add Stock Dialog */}
        <Dialog open={addStockDialogOpen} onOpenChange={setAddStockDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-green-600" />
                Add Stock
              </DialogTitle>
              <DialogDescription>
                Receive new inventory items or restock existing items
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="add-item">Item *</Label>
                <Select
                  value={addStockForm.itemId}
                  onValueChange={(value) => {
                    if (!value) return;
                    const item = inventory.find((i) => i.id === value);
                    setAddStockForm({
                      ...addStockForm,
                      itemId: value,
                      supplier: item?.supplier || "",
                    });
                  }}
                >
                  <SelectTrigger id="add-item">
                    <SelectValue placeholder="Select item" />
                  </SelectTrigger>
                  <SelectContent>
                    {inventory.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.item} ({item.currentStock} {item.unit} in stock)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-quantity">Quantity to Add *</Label>
                <Input
                  id="add-quantity"
                  type="number"
                  min="0"
                  step="0.1"
                  value={addStockForm.quantity}
                  onChange={(e) =>
                    setAddStockForm({ ...addStockForm, quantity: e.target.value })
                  }
                  placeholder="e.g., 50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-cost">Total Cost (₦)</Label>
                <Input
                  id="add-cost"
                  type="number"
                  min="0"
                  step="100"
                  value={addStockForm.cost}
                  onChange={(e) =>
                    setAddStockForm({ ...addStockForm, cost: e.target.value })
                  }
                  placeholder="e.g., 750000"
                />
                {addStockForm.quantity && addStockForm.cost && (
                  <p className="text-xs text-muted-foreground">
                    Unit cost: {formatCurrency(parseFloat(addStockForm.cost) / parseFloat(addStockForm.quantity))}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-supplier">Supplier</Label>
                <Input
                  id="add-supplier"
                  value={addStockForm.supplier}
                  onChange={(e) =>
                    setAddStockForm({ ...addStockForm, supplier: e.target.value })
                  }
                  placeholder="e.g., Zartech Limited"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-date">Date Received *</Label>
                <Input
                  id="add-date"
                  type="date"
                  value={addStockForm.date}
                  onChange={(e) =>
                    setAddStockForm({ ...addStockForm, date: e.target.value })
                  }
                />
              </div>

              {/* Summary */}
              {addStockForm.itemId && addStockForm.quantity && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Item:</span>
                      <span className="font-medium">
                        {inventory.find((i) => i.id === addStockForm.itemId)?.item}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Stock:</span>
                      <span className="font-medium">
                        {inventory.find((i) => i.id === addStockForm.itemId)?.currentStock}{" "}
                        {inventory.find((i) => i.id === addStockForm.itemId)?.unit}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">After Adding:</span>
                      <span className="font-medium text-green-700">
                        {(inventory.find((i) => i.id === addStockForm.itemId)?.currentStock || 0) +
                          parseFloat(addStockForm.quantity)}{" "}
                        {inventory.find((i) => i.id === addStockForm.itemId)?.unit}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setAddStockDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddStock}
                  disabled={!addStockForm.itemId || !addStockForm.quantity}
                  className="gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  Add to Stock
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
