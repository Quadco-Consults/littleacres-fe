"use client";

import { useState } from "react";
import { mockSales, formatCurrency, formatDate } from "@/lib/mockData";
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
  ShoppingCart,
  Plus,
  TrendingUp,
  Egg,
  Bird,
  Clock,
  Edit,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";

interface Sale {
  id: string;
  date: Date;
  type: "EGGS" | "BIRDS";
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  customer: string;
  status: "PAID" | "PENDING";
  paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY";
  notes?: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>(mockSales);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    type: "EGGS" as "EGGS" | "BIRDS",
    quantity: "",
    unitPrice: "",
    customer: "",
    paymentMethod: "CASH" as "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY",
    status: "PAID" as "PAID" | "PENDING",
    notes: "",
  });

  // Reset form
  const resetForm = () => {
    setFormData({
      date: format(new Date(), "yyyy-MM-dd"),
      type: "EGGS",
      quantity: "",
      unitPrice: "",
      customer: "",
      paymentMethod: "CASH",
      status: "PAID",
      notes: "",
    });
  };

  // Create sale
  const handleCreate = () => {
    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      date: new Date(formData.date),
      type: formData.type,
      quantity: parseFloat(formData.quantity),
      unitPrice: parseFloat(formData.unitPrice),
      totalAmount: parseFloat(formData.quantity) * parseFloat(formData.unitPrice),
      customer: formData.customer,
      paymentMethod: formData.paymentMethod,
      status: formData.status,
      notes: formData.notes,
    };

    setSales([newSale, ...sales]);
    setCreateDialogOpen(false);
    resetForm();
  };

  // Open edit dialog
  const handleOpenEdit = (sale: Sale) => {
    setSelectedSale(sale);
    setFormData({
      date: format(sale.date, "yyyy-MM-dd"),
      type: sale.type,
      quantity: sale.quantity.toString(),
      unitPrice: sale.unitPrice.toString(),
      customer: sale.customer,
      paymentMethod: sale.paymentMethod,
      status: sale.status,
      notes: sale.notes || "",
    });
    setEditDialogOpen(true);
  };

  // Update sale
  const handleUpdate = () => {
    if (!selectedSale) return;

    const updatedSale: Sale = {
      ...selectedSale,
      date: new Date(formData.date),
      type: formData.type,
      quantity: parseFloat(formData.quantity),
      unitPrice: parseFloat(formData.unitPrice),
      totalAmount: parseFloat(formData.quantity) * parseFloat(formData.unitPrice),
      customer: formData.customer,
      paymentMethod: formData.paymentMethod,
      status: formData.status,
      notes: formData.notes,
    };

    setSales(sales.map((s) => (s.id === selectedSale.id ? updatedSale : s)));
    setEditDialogOpen(false);
    setSelectedSale(null);
    resetForm();
  };

  // Delete sale
  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this sale?")) {
      setSales(sales.filter((s) => s.id !== id));
    }
  };
  // Calculate summary stats
  const totalSales = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const paidSales = sales
    .filter((s) => s.status === "PAID")
    .reduce((sum, sale) => sum + sale.totalAmount, 0);
  const pendingSales = sales
    .filter((s) => s.status === "PENDING")
    .reduce((sum, sale) => sum + sale.totalAmount, 0);

  const eggSales = sales.filter((s) => s.type === "EGGS");
  const birdSales = sales.filter((s) => s.type === "BIRDS");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight">Sales Management</h1>
            <p className="text-muted-foreground text-base">
              Track egg and bird sales, customers, and revenue
            </p>
          </div>
          <Button className="gap-2" onClick={() => setCreateDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            New Sale
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Sales
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <ShoppingCart className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(totalSales)}
              </div>
              <p className="text-xs text-muted-foreground">
                {sales.length} transactions
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Paid Sales
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-blue-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(paidSales)}
              </div>
              <p className="text-xs text-muted-foreground">
                {sales.filter((s) => s.status === "PAID").length} completed
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending Payments
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(pendingSales)}
              </div>
              <p className="text-xs text-muted-foreground">
                {sales.filter((s) => s.status === "PENDING").length} pending
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Egg Sales
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Egg className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {eggSales.reduce((sum, s) => sum + s.quantity, 0).toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                crates sold
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Sales Table */}
        <Card className="border">
          <CardHeader>
            <CardTitle className="text-lg">Recent Sales</CardTitle>
            <CardDescription className="text-sm">
              All sales transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow
                      key={sale.id}
                      className="hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">
                        {formatDate(sale.date)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={sale.type === "EGGS" ? "default" : "secondary"}
                          className="gap-1"
                        >
                          {sale.type === "EGGS" ? (
                            <Egg className="h-3 w-3" />
                          ) : (
                            <Bird className="h-3 w-3" />
                          )}
                          {sale.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{sale.customer}</TableCell>
                      <TableCell className="text-right font-medium">
                        {sale.quantity.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(sale.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(sale.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {sale.paymentMethod.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            sale.status === "PAID" ? "default" : "secondary"
                          }
                          className={
                            sale.status === "PAID"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                          }
                        >
                          {sale.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEdit(sale)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(sale.id)}
                          >
                            <Trash2 className="h-3 w-3 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Create Sale Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Record New Sale
              </DialogTitle>
              <DialogDescription>
                Add a new sale transaction to the system
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-date">Date *</Label>
                  <Input
                    id="create-date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-type">Product Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, type: value as "EGGS" | "BIRDS" })
                    }
                  >
                    <SelectTrigger id="create-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EGGS">Eggs</SelectItem>
                      <SelectItem value="BIRDS">Birds</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-quantity">Quantity *</Label>
                  <Input
                    id="create-quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder={formData.type === "EGGS" ? "Crates" : "Birds"}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-unitPrice">Unit Price (₦) *</Label>
                  <Input
                    id="create-unitPrice"
                    type="number"
                    min="0"
                    step="100"
                    value={formData.unitPrice}
                    onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                    placeholder="e.g., 2500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-customer">Customer Name *</Label>
                  <Input
                    id="create-customer"
                    value={formData.customer}
                    onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                    placeholder="e.g., Shoprite Abuja"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-paymentMethod">Payment Method *</Label>
                  <Select
                    value={formData.paymentMethod}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, paymentMethod: value as "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" })
                    }
                  >
                    <SelectTrigger id="create-paymentMethod">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Cash</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                      <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="create-status">Payment Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, status: value as "PAID" | "PENDING" })
                    }
                  >
                    <SelectTrigger id="create-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="create-notes">Notes (Optional)</Label>
                  <Textarea
                    id="create-notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Any additional notes about this sale..."
                    rows={2}
                  />
                </div>
              </div>

              {/* Total Preview */}
              {formData.quantity && formData.unitPrice && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Amount:</span>
                    <span className="text-2xl font-bold text-green-700">
                      {formatCurrency(parseFloat(formData.quantity) * parseFloat(formData.unitPrice))}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreate}
                  disabled={
                    !formData.date ||
                    !formData.quantity ||
                    !formData.unitPrice ||
                    !formData.customer
                  }
                >
                  Record Sale
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Sale Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-primary" />
                Edit Sale
              </DialogTitle>
              <DialogDescription>
                Update sale transaction details
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-date">Date *</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-type">Product Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, type: value as "EGGS" | "BIRDS" })
                    }
                  >
                    <SelectTrigger id="edit-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EGGS">Eggs</SelectItem>
                      <SelectItem value="BIRDS">Birds</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-quantity">Quantity *</Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder={formData.type === "EGGS" ? "Crates" : "Birds"}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-unitPrice">Unit Price (₦) *</Label>
                  <Input
                    id="edit-unitPrice"
                    type="number"
                    min="0"
                    step="100"
                    value={formData.unitPrice}
                    onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                    placeholder="e.g., 2500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-customer">Customer Name *</Label>
                  <Input
                    id="edit-customer"
                    value={formData.customer}
                    onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                    placeholder="e.g., Shoprite Abuja"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-paymentMethod">Payment Method *</Label>
                  <Select
                    value={formData.paymentMethod}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, paymentMethod: value as "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" })
                    }
                  >
                    <SelectTrigger id="edit-paymentMethod">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Cash</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                      <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-status">Payment Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      value && setFormData({ ...formData, status: value as "PAID" | "PENDING" })
                    }
                  >
                    <SelectTrigger id="edit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="edit-notes">Notes (Optional)</Label>
                  <Textarea
                    id="edit-notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Any additional notes about this sale..."
                    rows={2}
                  />
                </div>
              </div>

              {/* Total Preview */}
              {formData.quantity && formData.unitPrice && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Amount:</span>
                    <span className="text-2xl font-bold text-green-700">
                      {formatCurrency(parseFloat(formData.quantity) * parseFloat(formData.unitPrice))}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdate}
                  disabled={
                    !formData.date ||
                    !formData.quantity ||
                    !formData.unitPrice ||
                    !formData.customer
                  }
                >
                  Update Sale
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
