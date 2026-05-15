"use client";

import { useState } from "react";
import { mockProcurement, formatCurrency, formatDate } from "@/lib/mockData";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Package,
  Plus,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  CheckCheck,
} from "lucide-react";

interface ProcurementItem {
  id: string;
  date: Date;
  category: string;
  item: string;
  supplier: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: "PENDING" | "DELIVERED";
  paymentStatus: "PENDING" | "PAID";
}

export default function ProcurementPage() {
  const [procurement, setProcurement] = useState<ProcurementItem[]>(mockProcurement);
  const [receivingItem, setReceivingItem] = useState<ProcurementItem | null>(null);
  const [receivedQuantity, setReceivedQuantity] = useState(0);
  const [receivingNotes, setReceivingNotes] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleReceiveDelivery = (item: ProcurementItem) => {
    setReceivingItem(item);
    setReceivedQuantity(item.quantity);
    setReceivingNotes("");
    setDialogOpen(true);
  };

  const confirmReceive = () => {
    if (!receivingItem) return;

    // Update procurement status
    setProcurement(
      procurement.map((item) =>
        item.id === receivingItem.id ? { ...item, status: "DELIVERED" as const } : item
      )
    );

    console.log("Received delivery:", {
      itemId: receivingItem.id,
      item: receivingItem.item,
      orderedQuantity: receivingItem.quantity,
      receivedQuantity,
      notes: receivingNotes,
      addedToInventory: true,
    });

    setDialogOpen(false);
    setReceivingItem(null);
  };
  // Calculate summary stats
  const totalSpend = procurement.reduce(
    (sum, proc) => sum + proc.totalAmount,
    0
  );
  const delivered = procurement.filter((p) => p.status === "DELIVERED");
  const pending = procurement.filter((p) => p.status === "PENDING");
  const unpaid = procurement.filter((p) => p.paymentStatus === "PENDING");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight">
              Procurement Management
            </h1>
            <p className="text-muted-foreground text-base">
              Track purchases of feed, medicine, equipment, and supplies
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Purchase Order
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Procurement
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <ShoppingBag className="h-4 w-4 text-purple-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(totalSpend)}
              </div>
              <p className="text-xs text-muted-foreground">
                {mockProcurement.length} purchase orders
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Delivered
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(
                  delivered.reduce((sum, p) => sum + p.totalAmount, 0)
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {delivered.length} orders received
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending Delivery
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(
                  pending.reduce((sum, p) => sum + p.totalAmount, 0)
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {pending.length} orders pending
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Unpaid Invoices
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(
                  unpaid.reduce((sum, p) => sum + p.totalAmount, 0)
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {unpaid.length} invoices due
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Procurement Table */}
        <Card className="border">
          <CardHeader>
            <CardTitle className="text-lg">Purchase Orders</CardTitle>
            <CardDescription className="text-sm">
              All procurement transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {procurement.map((proc) => (
                    <TableRow
                      key={proc.id}
                      className="hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">
                        {formatDate(proc.date)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{proc.category}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {proc.item}
                      </TableCell>
                      <TableCell className="text-sm">
                        {proc.supplier}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {proc.quantity.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(proc.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(proc.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            proc.status === "DELIVERED" ? "default" : "secondary"
                          }
                          className={
                            proc.status === "DELIVERED"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                          }
                        >
                          {proc.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            proc.paymentStatus === "PAID"
                              ? "default"
                              : "secondary"
                          }
                          className={
                            proc.paymentStatus === "PAID"
                              ? "bg-blue-100 text-blue-700 hover:bg-blue-100"
                              : "bg-red-100 text-red-700 hover:bg-red-100"
                          }
                        >
                          {proc.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {proc.status === "PENDING" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReceiveDelivery(proc)}
                            className="gap-1"
                          >
                            <Truck className="h-3 w-3" />
                            Receive
                          </Button>
                        ) : (
                          <Badge variant="outline" className="gap-1 bg-green-50 text-green-700 border-green-200">
                            <CheckCheck className="h-3 w-3" />
                            Received
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Receive Delivery Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-green-600" />
                Receive Delivery
              </DialogTitle>
              <DialogDescription>
                Confirm receipt of items and add them to inventory
              </DialogDescription>
            </DialogHeader>

            {receivingItem && (
              <div className="space-y-6">
                {/* Order Details */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Item</div>
                    <div className="font-medium">{receivingItem.item}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Category</div>
                    <div className="font-medium">{receivingItem.category}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Supplier</div>
                    <div className="font-medium">{receivingItem.supplier}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Order Date</div>
                    <div className="font-medium">{formatDate(receivingItem.date)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Ordered Quantity</div>
                    <div className="font-medium text-lg">{receivingItem.quantity.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Total Amount</div>
                    <div className="font-medium text-lg">{formatCurrency(receivingItem.totalAmount)}</div>
                  </div>
                </div>

                {/* Received Quantity */}
                <div className="space-y-2">
                  <Label htmlFor="received-quantity">Received Quantity</Label>
                  <Input
                    id="received-quantity"
                    type="number"
                    min="0"
                    max={receivingItem.quantity}
                    value={receivedQuantity || ""}
                    onChange={(e) => setReceivedQuantity(parseFloat(e.target.value) || 0)}
                    placeholder="Enter quantity received"
                  />
                  {receivedQuantity < receivingItem.quantity && (
                    <p className="text-sm text-amber-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Partial delivery: {receivingItem.quantity - receivedQuantity} units short
                    </p>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor="receiving-notes">Delivery Notes (Optional)</Label>
                  <Textarea
                    id="receiving-notes"
                    value={receivingNotes}
                    onChange={(e) => setReceivingNotes(e.target.value)}
                    placeholder="Any notes about the delivery condition, packaging, etc."
                    rows={3}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    This will add {receivedQuantity} units to inventory
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={confirmReceive}
                      disabled={receivedQuantity <= 0}
                      className="gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Receipt
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
