"use client";

import { useState } from "react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  mockOrders,
  mockProducts,
  calculateOrderStats,
  formatCurrency,
  type CustomerOrder,
  type Product,
} from "@/lib/mockProducts";
import {
  ClipboardList,
  CheckCircle,
  Clock,
  Package,
  Truck,
  XCircle,
  Eye,
  DollarSign,
  AlertCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";

interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>(mockOrders);
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [createOrderDialogOpen, setCreateOrderDialogOpen] = useState(false);

  // New order form state
  const [orderForm, setOrderForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    paymentMethod: "CASH_ON_DELIVERY" as CustomerOrder["paymentMethod"],
    notes: "",
  });

  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [currentItem, setCurrentItem] = useState({
    productId: "",
    quantity: "1",
  });

  const stats = calculateOrderStats();

  // Filter orders
  const filteredOrders =
    filterStatus === "ALL"
      ? orders
      : orders.filter((order) => order.orderStatus === filterStatus);

  // Update order status
  const updateOrderStatus = (
    orderId: string,
    newStatus: CustomerOrder["orderStatus"]
  ) => {
    setOrders(
      orders.map((order) =>
        order.id === orderId ? { ...order, orderStatus: newStatus } : order
      )
    );
    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, orderStatus: newStatus });
    }
  };

  // Update payment status
  const updatePaymentStatus = (
    orderId: string,
    newStatus: CustomerOrder["paymentStatus"]
  ) => {
    setOrders(
      orders.map((order) =>
        order.id === orderId ? { ...order, paymentStatus: newStatus } : order
      )
    );
    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, paymentStatus: newStatus });
    }
  };

  // Get status badge variant
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return { variant: "secondary" as const, color: "text-yellow-700" };
      case "CONFIRMED":
        return { variant: "default" as const, color: "text-blue-700" };
      case "PROCESSING":
        return { variant: "default" as const, color: "text-purple-700" };
      case "READY":
        return { variant: "default" as const, color: "text-green-700" };
      case "DELIVERED":
        return { variant: "default" as const, color: "text-green-700" };
      case "CANCELLED":
        return { variant: "secondary" as const, color: "text-red-700" };
      default:
        return { variant: "secondary" as const, color: "" };
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return { variant: "default" as const, color: "bg-green-100 text-green-800" };
      case "PENDING":
        return { variant: "secondary" as const, color: "bg-yellow-100 text-yellow-800" };
      case "FAILED":
        return { variant: "secondary" as const, color: "bg-red-100 text-red-800" };
      default:
        return { variant: "secondary" as const, color: "" };
    }
  };

  // Add item to order
  const handleAddItem = () => {
    if (!currentItem.productId || !currentItem.quantity) return;

    const product = mockProducts.find((p) => p.id === currentItem.productId);
    if (!product) return;

    const quantity = parseInt(currentItem.quantity);
    const newItem: OrderItem = {
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      total: product.price * quantity,
    };

    setOrderItems([...orderItems, newItem]);
    setCurrentItem({ productId: "", quantity: "1" });
  };

  // Remove item from order
  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  // Calculate totals
  const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
  const deliveryFee = 1000; // Fixed delivery fee
  const total = subtotal + deliveryFee;

  // Create new order
  const handleCreateOrder = () => {
    if (!orderForm.customerName || !orderForm.customerPhone || !orderForm.deliveryAddress || orderItems.length === 0) {
      alert("Please fill in all required fields and add at least one item");
      return;
    }

    const orderNumber = `LAR-2026-${String(orders.length + 1).padStart(3, "0")}`;

    const newOrder: CustomerOrder = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerName: orderForm.customerName,
      customerPhone: orderForm.customerPhone,
      customerEmail: orderForm.customerEmail,
      deliveryAddress: orderForm.deliveryAddress,
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: orderForm.paymentMethod,
      paymentStatus: orderForm.paymentMethod === "PAYSTACK" ? "PENDING" : "PENDING",
      orderStatus: "PENDING",
      orderDate: new Date(),
      notes: orderForm.notes,
    };

    setOrders([newOrder, ...orders]);
    setCreateOrderDialogOpen(false);

    // Reset form
    setOrderForm({
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryAddress: "",
      paymentMethod: "CASH_ON_DELIVERY",
      notes: "",
    });
    setOrderItems([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Customer Orders</h1>
            <p className="text-muted-foreground mt-1">
              Manage e-commerce orders and payments
            </p>
          </div>
          <Button className="gap-2" onClick={() => setCreateOrderDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                {stats.totalOrders}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <Clock className="h-5 w-5 text-yellow-600" />
                {stats.pendingOrders}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                {stats.completedOrders}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">
                {formatCurrency(stats.totalRevenue)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pending Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-700">
                {formatCurrency(stats.pendingPayments)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle>All Orders</CardTitle>
                <CardDescription>
                  View and manage customer orders from the e-commerce platform
                </CardDescription>
              </div>
              <Select value={filterStatus} onValueChange={(v) => v !== null && setFilterStatus(v)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Orders</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="PROCESSING">Processing</SelectItem>
                  <SelectItem value="READY">Ready</SelectItem>
                  <SelectItem value="DELIVERED">Delivered</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                        No orders found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">
                          {order.orderNumber}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{order.customerName}</p>
                            <p className="text-xs text-muted-foreground">
                              {order.customerPhone}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">
                            {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                          </p>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(order.total)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={getPaymentBadge(order.paymentStatus).color}
                            variant={getPaymentBadge(order.paymentStatus).variant}
                          >
                            {order.paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadge(order.orderStatus).variant}>
                            {order.orderStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {format(order.orderDate, "MMM dd, yyyy")}
                          <p className="text-xs text-muted-foreground">
                            {format(order.orderDate, "h:mm a")}
                          </p>
                        </TableCell>
                        <TableCell className="text-right">
                          <Dialog>
                            <DialogTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                />
                              }
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Order Details</DialogTitle>
                                <DialogDescription>
                                  {selectedOrder?.orderNumber} •{" "}
                                  {selectedOrder && format(selectedOrder.orderDate, "MMMM dd, yyyy 'at' h:mm a")}
                                </DialogDescription>
                              </DialogHeader>

                              {selectedOrder && (
                                <div className="space-y-6">
                                  {/* Customer Information */}
                                  <div>
                                    <h3 className="font-semibold mb-3">Customer Information</h3>
                                    <div className="grid gap-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-muted-foreground">Name:</span>
                                        <span className="font-medium">{selectedOrder.customerName}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-muted-foreground">Phone:</span>
                                        <span className="font-medium">{selectedOrder.customerPhone}</span>
                                      </div>
                                      {selectedOrder.customerEmail && (
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Email:</span>
                                          <span className="font-medium">{selectedOrder.customerEmail}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between items-start">
                                        <span className="text-muted-foreground">Address:</span>
                                        <span className="font-medium text-right max-w-xs">
                                          {selectedOrder.deliveryAddress}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Order Items */}
                                  <div>
                                    <h3 className="font-semibold mb-3">Order Items</h3>
                                    <div className="border rounded-lg overflow-hidden">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>Product</TableHead>
                                            <TableHead className="text-right">Qty</TableHead>
                                            <TableHead className="text-right">Price</TableHead>
                                            <TableHead className="text-right">Total</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {selectedOrder.items.map((item, idx) => (
                                            <TableRow key={idx}>
                                              <TableCell className="font-medium">
                                                {item.productName}
                                              </TableCell>
                                              <TableCell className="text-right">
                                                {item.quantity}
                                              </TableCell>
                                              <TableCell className="text-right">
                                                {formatCurrency(item.unitPrice)}
                                              </TableCell>
                                              <TableCell className="text-right font-medium">
                                                {formatCurrency(item.total)}
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  </div>

                                  {/* Order Summary */}
                                  <div className="border-t pt-4">
                                    <div className="space-y-2">
                                      <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Subtotal:</span>
                                        <span className="font-medium">
                                          {formatCurrency(selectedOrder.subtotal)}
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Delivery Fee:</span>
                                        <span className="font-medium">
                                          {formatCurrency(selectedOrder.deliveryFee)}
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-lg font-bold border-t pt-2">
                                        <span>Total:</span>
                                        <span className="text-green-700">
                                          {formatCurrency(selectedOrder.total)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Payment & Status Management */}
                                  <div className="grid sm:grid-cols-2 gap-4 border-t pt-4">
                                    <div>
                                      <Label className="text-sm font-medium mb-2 block">
                                        Payment Status
                                      </Label>
                                      <Select
                                        value={selectedOrder.paymentStatus}
                                        onValueChange={(value) =>
                                          value && updatePaymentStatus(selectedOrder.id, value as CustomerOrder["paymentStatus"])
                                        }
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="PENDING">Pending</SelectItem>
                                          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                                          <SelectItem value="FAILED">Failed</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <p className="text-xs text-muted-foreground mt-1">
                                        Method: {selectedOrder.paymentMethod.replace("_", " ")}
                                      </p>
                                      {selectedOrder.paystackReference && (
                                        <p className="text-xs text-muted-foreground">
                                          Ref: {selectedOrder.paystackReference}
                                        </p>
                                      )}
                                    </div>

                                    <div>
                                      <Label className="text-sm font-medium mb-2 block">
                                        Order Status
                                      </Label>
                                      <Select
                                        value={selectedOrder.orderStatus}
                                        onValueChange={(value) =>
                                          value && updateOrderStatus(selectedOrder.id, value as CustomerOrder["orderStatus"])
                                        }
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="PENDING">Pending</SelectItem>
                                          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                                          <SelectItem value="PROCESSING">Processing</SelectItem>
                                          <SelectItem value="READY">Ready</SelectItem>
                                          <SelectItem value="DELIVERED">Delivered</SelectItem>
                                          <SelectItem value="CANCELLED">Cancelled</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>

                                  {/* Notes */}
                                  {selectedOrder.notes && (
                                    <div className="border-t pt-4">
                                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                                        <AlertCircle className="h-4 w-4" />
                                        Notes
                                      </h3>
                                      <p className="text-sm text-muted-foreground">
                                        {selectedOrder.notes}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Create Order Dialog */}
        <Dialog open={createOrderDialogOpen} onOpenChange={setCreateOrderDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Create New Order
              </DialogTitle>
              <DialogDescription>
                Add a new customer order to the system
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Customer Information */}
              <div>
                <h3 className="font-semibold mb-3">Customer Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerName">Customer Name *</Label>
                    <Input
                      id="customerName"
                      value={orderForm.customerName}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, customerName: e.target.value })
                      }
                      placeholder="e.g., John Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customerPhone">Phone Number *</Label>
                    <Input
                      id="customerPhone"
                      value={orderForm.customerPhone}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, customerPhone: e.target.value })
                      }
                      placeholder="e.g., +234 803 456 7890"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customerEmail">Email (Optional)</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      value={orderForm.customerEmail}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, customerEmail: e.target.value })
                      }
                      placeholder="e.g., customer@example.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method *</Label>
                    <Select
                      value={orderForm.paymentMethod}
                      onValueChange={(value) =>
                        value && setOrderForm({ ...orderForm, paymentMethod: value as CustomerOrder["paymentMethod"] })
                      }
                    >
                      <SelectTrigger id="paymentMethod">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CASH_ON_DELIVERY">Cash on Delivery</SelectItem>
                        <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                        <SelectItem value="PAYSTACK">Paystack</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="col-span-2 space-y-2">
                    <Label htmlFor="deliveryAddress">Delivery Address *</Label>
                    <Textarea
                      id="deliveryAddress"
                      value={orderForm.deliveryAddress}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, deliveryAddress: e.target.value })
                      }
                      placeholder="Enter full delivery address..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h3 className="font-semibold mb-3">Order Items</h3>

                {/* Add Item Form */}
                <div className="grid grid-cols-3 gap-4 mb-4 p-4 border rounded-lg bg-muted/30">
                  <div className="col-span-2 space-y-2">
                    <Label htmlFor="product">Select Product</Label>
                    <Select
                      value={currentItem.productId}
                      onValueChange={(value) =>
                        setCurrentItem({ ...currentItem, productId: value || "" })
                      }
                    >
                      <SelectTrigger id="product">
                        <SelectValue placeholder="Choose product" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockProducts
                          .filter((p) => p.inStock)
                          .map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.name} - {formatCurrency(product.price)} per {product.unit}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <div className="flex gap-2">
                      <Input
                        id="quantity"
                        type="number"
                        min="1"
                        value={currentItem.quantity}
                        onChange={(e) =>
                          setCurrentItem({ ...currentItem, quantity: e.target.value })
                        }
                      />
                      <Button onClick={handleAddItem} disabled={!currentItem.productId}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Items List */}
                {orderItems.length > 0 ? (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orderItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{item.productName}</TableCell>
                            <TableCell className="text-right">{item.quantity}</TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(item.unitPrice)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(item.total)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemoveItem(index)}
                              >
                                <Trash2 className="h-3 w-3 text-red-600" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground border rounded-lg">
                    <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No items added yet</p>
                  </div>
                )}
              </div>

              {/* Order Summary */}
              {orderItems.length > 0 && (
                <div className="border-t pt-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Delivery Fee:</span>
                      <span className="font-medium">{formatCurrency(deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span>Total:</span>
                      <span className="text-green-700">{formatCurrency(total)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                  placeholder="Any special instructions or notes..."
                  rows={2}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCreateOrderDialogOpen(false);
                    setOrderForm({
                      customerName: "",
                      customerPhone: "",
                      customerEmail: "",
                      deliveryAddress: "",
                      paymentMethod: "CASH_ON_DELIVERY",
                      notes: "",
                    });
                    setOrderItems([]);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateOrder}
                  disabled={
                    !orderForm.customerName ||
                    !orderForm.customerPhone ||
                    !orderForm.deliveryAddress ||
                    orderItems.length === 0
                  }
                >
                  Create Order
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Import Label component
import { Label } from "@/components/ui/label";
