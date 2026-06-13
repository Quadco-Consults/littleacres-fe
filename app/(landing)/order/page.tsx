"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { mockProducts, formatCurrency, type Product } from "@/lib/mockProducts";
import { ShoppingCart, Plus, Minus, Trash2, ArrowLeft, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CartItem {
  product: Product;
  quantity: number;
}

export default function OrderPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const deliveryFee = subtotal >= 20000 ? 0 : subtotal > 0 ? 1000 : 0;
  const total = subtotal + deliveryFee;

  // Add product to cart
  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.product.id === product.id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  // Update quantity
  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
    } else {
      setCart(
        cart.map((item) =>
          item.product.id === productId ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  // Remove from cart
  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  // Submit order
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();

    // In a real app, this would send the order to the backend
    console.log("Order submitted:", {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      paymentMethod,
      items: cart,
      total,
    });

    // Show success message
    setOrderSubmitted(true);

    // Reset form after 3 seconds
    setTimeout(() => {
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setDeliveryAddress("");
      setPaymentMethod("");
      setOrderSubmitted(false);
    }, 5000);
  };

  if (orderSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-lg border-2 border-green-200">
          <CardContent className="p-12 text-center">
            <CheckCircle className="h-20 w-20 text-green-600 mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-4">Order Confirmed!</h2>
            <p className="text-gray-600 mb-6">
              Thank you for your order. We'll contact you shortly to confirm delivery details.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Order total: <span className="font-bold text-green-700">{formatCurrency(total)}</span>
            </p>
            <Link href="/">
              <Button className="bg-green-700 hover:bg-green-800">
                Return to Homepage
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto flex h-20 items-center justify-between px-6 lg:px-12 max-w-7xl">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative h-12 w-12">
              <Image
                src="/logo.png"
                alt="Little Acres Ranch"
                fill
                className="object-contain"
              />
            </div>
            <div>
              <div className="text-lg font-bold">Little Acres Ranch</div>
              <div className="text-xs text-muted-foreground">Place Your Order</div>
            </div>
          </Link>
          <Link href="/">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 lg:px-12 py-12 max-w-7xl">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Side - Product Selection */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Select Products</h1>
              <p className="text-muted-foreground">
                Choose fresh farm products for delivery
              </p>
            </div>

            {/* Product Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              {mockProducts.filter((p) => p.inStock).map((product) => (
                <Card key={product.id} className="border-2 hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="relative h-20 w-20 bg-green-50 rounded-lg flex-shrink-0">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-contain p-2"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm mb-1">{product.name}</h3>
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-green-700">
                              {formatCurrency(product.price)}
                            </span>
                            <span className="text-xs text-muted-foreground ml-1">
                              /{product.unit}
                            </span>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => addToCart(product)}
                            className="bg-green-700 hover:bg-green-800 h-8"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Right Side - Cart & Checkout */}
          <div className="space-y-6">
            {/* Cart Summary */}
            <Card className="border-2 sticky top-24">
              <CardHeader className="border-b bg-green-50">
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Your Cart ({cart.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {cart.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Your cart is empty
                  </p>
                ) : (
                  <>
                    <div className="space-y-3 mb-4">
                      {cart.map((item) => (
                        <div key={item.product.id} className="flex gap-3 pb-3 border-b last:border-0">
                          <div className="relative h-12 w-12 bg-green-50 rounded flex-shrink-0">
                            <Image
                              src={item.product.image}
                              alt={item.product.name}
                              fill
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm">{item.product.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(item.product.price)} × {item.quantity}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                className="h-6 w-6 p-0"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="text-sm font-medium w-8 text-center">
                                {item.quantity}
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                className="h-6 w-6 p-0"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => removeFromCart(item.product.id)}
                                className="h-6 w-6 p-0 ml-auto text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">
                              {formatCurrency(item.product.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Order Summary */}
                    <div className="space-y-2 pt-4 border-t">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal:</span>
                        <span className="font-medium">{formatCurrency(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Delivery Fee:</span>
                        <span className="font-medium">
                          {deliveryFee === 0 ? (
                            <Badge variant="secondary" className="text-xs">FREE</Badge>
                          ) : (
                            formatCurrency(deliveryFee)
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-lg font-bold pt-2 border-t">
                        <span>Total:</span>
                        <span className="text-green-700">{formatCurrency(total)}</span>
                      </div>
                      {subtotal > 0 && subtotal < 20000 && (
                        <p className="text-xs text-muted-foreground">
                          Add {formatCurrency(20000 - subtotal)} more for free delivery
                        </p>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Checkout Form */}
            {cart.length > 0 && (
              <Card className="border-2">
                <CardHeader className="border-b">
                  <CardTitle>Delivery Information</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <form onSubmit={handleSubmitOrder} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="John Doe"
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+234 803 456 7890"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email">Email (Optional)</Label>
                      <Input
                        id="email"
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="john@example.com"
                      />
                    </div>

                    <div>
                      <Label htmlFor="address">Delivery Address *</Label>
                      <Textarea
                        id="address"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Street address, area, Kuje, Abuja"
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="payment">Payment Method *</Label>
                      <Select value={paymentMethod} onValueChange={(v) => v !== null && setPaymentMethod(v)} required>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PAYSTACK">Pay Online (Paystack)</SelectItem>
                          <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                          <SelectItem value="CASH_ON_DELIVERY">Cash on Delivery</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-green-700 hover:bg-green-800 h-12 text-base"
                    >
                      Place Order - {formatCurrency(total)}
                    </Button>

                    <p className="text-xs text-center text-muted-foreground">
                      By placing this order, you agree to our terms and conditions
                    </p>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
