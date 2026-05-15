import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Egg,
  DollarSign,
  Package,
  ShoppingCart,
  BarChart3,
  Smartphone,
} from "lucide-react";
import { mockProducts, formatCurrency } from "@/lib/mockProducts";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header with Real Logo */}
      <header className="border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 sticky top-0 z-50">
        <div className="container mx-auto flex h-20 items-center justify-between px-6 lg:px-12 max-w-7xl">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12">
              <Image
                src="/logo.png"
                alt="Little Acres Ranch Logo"
                fill
                className="object-contain"
              />
            </div>
            <div>
              <div className="text-lg font-bold text-foreground">
                Little Acres Ranch
              </div>
              <div className="text-xs text-muted-foreground">
                Farm Management System
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a href="#shop">
              <Button size="lg" className="bg-green-700 hover:bg-green-800 h-11 px-6">
                Order Now
              </Button>
            </a>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-11 px-6 hidden sm:inline-flex">
                Staff Login
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Farm Background */}
      <section className="relative overflow-hidden bg-gradient-to-b from-green-50 via-green-25 to-white py-20 sm:py-32">
        <div className="absolute inset-0 opacity-5">
          <Image
            src="/green-field-farm.jpg"
            alt="Little Acres Farm"
            fill
            className="object-cover"
            priority
          />
        </div>
        <div className="container mx-auto relative px-6 lg:px-12 max-w-7xl">
          <div className="mx-auto max-w-4xl text-center">
            {/* Logo */}
            <div className="mb-8 flex justify-center">
              <div className="relative h-28 w-28">
                <Image
                  src="/logo.png"
                  alt="Little Acres Ranch"
                  fill
                  className="object-contain drop-shadow-xl"
                />
              </div>
            </div>

            {/* Heading */}
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl text-gray-900 leading-tight">
              Modern Farm Management
              <span className="block text-green-700 mt-3">
                For Little Acres Ranch
              </span>
            </h1>

            {/* Description */}
            <p className="mt-8 text-lg text-gray-600 sm:text-xl max-w-2xl mx-auto leading-relaxed">
              Complete livestock management system for poultry, cattle, and crops.
              Track production, sales, inventory, and financials all in one place.
            </p>

            {/* CTA Buttons */}
            <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:justify-center sm:gap-4">
              <Link href="/login" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="h-14 px-8 text-base w-full sm:w-auto bg-green-700 hover:bg-green-800 font-medium"
                >
                  Access Dashboard →
                </Button>
              </Link>
              <a href="#features" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 px-8 text-base w-full sm:w-auto border-2 font-medium"
                >
                  Learn More
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container mx-auto px-6 lg:px-12 py-16 -mt-4 max-w-7xl">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-5xl mx-auto">
          <Card className="border-2 shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="flex flex-col items-center justify-center p-6 min-h-[140px]">
              <div className="text-4xl font-bold text-green-700 mb-2">4,319</div>
              <div className="text-sm text-muted-foreground text-center font-medium">
                Active Birds
              </div>
            </CardContent>
          </Card>
          <Card className="border-2 shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="flex flex-col items-center justify-center p-6 min-h-[140px]">
              <div className="text-4xl font-bold text-green-700 mb-2">₦16M</div>
              <div className="text-sm text-muted-foreground text-center font-medium">
                Monthly Revenue
              </div>
            </CardContent>
          </Card>
          <Card className="border-2 shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="flex flex-col items-center justify-center p-6 min-h-[140px]">
              <div className="text-4xl font-bold text-green-700 mb-2">24/7</div>
              <div className="text-sm text-muted-foreground text-center font-medium">
                Farm Access
              </div>
            </CardContent>
          </Card>
          <Card className="border-2 shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="flex flex-col items-center justify-center p-6 min-h-[140px]">
              <div className="text-4xl font-bold text-green-700 mb-2">100%</div>
              <div className="text-sm text-muted-foreground text-center font-medium">
                Mobile-First
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Farm Photos Showcase */}
      <section className="container mx-auto px-6 lg:px-12 py-20 max-w-7xl">
        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <div className="relative h-80 rounded-2xl overflow-hidden shadow-2xl hover:shadow-3xl transition-shadow">
            <Image
              src="/cattle-herd.jpg"
              alt="Little Acres Cattle"
              fill
              className="object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div className="relative h-80 rounded-2xl overflow-hidden shadow-2xl hover:shadow-3xl transition-shadow">
            <Image
              src="/team-group-photo.jpg"
              alt="Little Acres Team"
              fill
              className="object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
        </div>
      </section>

      {/* Shop Section */}
      <section id="shop" className="bg-white py-20 sm:py-24 scroll-mt-20">
        <div className="container mx-auto px-6 lg:px-12 max-w-7xl">
          <div className="mx-auto max-w-6xl">
            {/* Section Header */}
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl text-gray-900 mb-4">
                Order Fresh Farm Products
              </h2>
              <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
                Fresh eggs, milk, and poultry delivered straight from our farm to your doorstep
              </p>
            </div>

            {/* Products Grid */}
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {mockProducts.filter((p) => p.inStock).map((product) => (
                <Card key={product.id} className="border-2 hover:shadow-lg transition-shadow overflow-hidden">
                  <div className="relative h-48 bg-gradient-to-br from-green-50 to-green-100">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-contain p-8"
                    />
                    {!product.inStock && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Badge variant="secondary" className="text-base">
                          Out of Stock
                        </Badge>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="font-bold text-lg mb-2">{product.name}</h3>
                      <p className="text-sm text-gray-600 leading-relaxed mb-3">
                        {product.description}
                      </p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-green-700">
                          {formatCurrency(product.price)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          per {product.unit}
                        </span>
                      </div>
                    </div>
                    <Link href="/order">
                      <Button
                        className="w-full bg-green-700 hover:bg-green-800"
                        disabled={!product.inStock}
                      >
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Add to Cart
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Shop Notice */}
            <div className="mt-12 text-center">
              <Card className="border-2 border-green-200 bg-green-50/50 max-w-2xl mx-auto">
                <CardContent className="p-6">
                  <p className="text-gray-700 mb-2">
                    <strong>Delivery Information:</strong> We deliver within Kuje and surrounding areas in Abuja.
                  </p>
                  <p className="text-sm text-gray-600">
                    Orders placed before 2pm are delivered the same day. Free delivery for orders above ₦20,000.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-gray-50 py-20 sm:py-24">
        <div className="container mx-auto px-6 lg:px-12 max-w-7xl">
          <div className="mx-auto max-w-6xl">
            {/* Section Header */}
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl text-gray-900 mb-4">
                Complete Farm Management Solution
              </h2>
              <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
                Everything you need to manage your livestock farm efficiently
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-green-100 p-3">
                      <Egg className="h-7 w-7 text-green-700" />
                    </div>
                    <h3 className="font-bold text-lg">Poultry Management</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Track batches, mortality, feed consumption, egg production,
                    and vaccination schedules with automated calculations.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-blue-100 p-3">
                      <DollarSign className="h-7 w-7 text-blue-700" />
                    </div>
                    <h3 className="font-bold text-lg">Financial Tracking</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Monitor revenue, expenses, profit margins, and cashflow.
                    Get complete financial visibility of your farm operations.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-amber-100 p-3">
                      <ShoppingCart className="h-7 w-7 text-amber-700" />
                    </div>
                    <h3 className="font-bold text-lg">Sales Management</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Record egg and livestock sales, track customers, manage
                    payments, and monitor revenue streams.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-purple-100 p-3">
                      <Package className="h-7 w-7 text-purple-700" />
                    </div>
                    <h3 className="font-bold text-lg">Procurement & Inventory</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Manage feed purchases, medicine stock, equipment, and supplies.
                    Get low-stock alerts automatically.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-green-100 p-3">
                      <BarChart3 className="h-7 w-7 text-green-700" />
                    </div>
                    <h3 className="font-bold text-lg">Analytics & Reports</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Visual dashboards with production trends, mortality rates,
                    and performance metrics for data-driven decisions.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="rounded-xl bg-blue-100 p-3">
                      <Smartphone className="h-7 w-7 text-blue-700" />
                    </div>
                    <h3 className="font-bold text-lg">Mobile-First</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Built for field staff with touch-optimized interface.
                    Works perfectly on mobile devices and tablets.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-6 lg:px-12 py-20 max-w-7xl">
        <Card className="max-w-4xl mx-auto border-2 border-green-200 shadow-xl bg-gradient-to-br from-green-50 to-white">
          <CardContent className="p-12 sm:p-16">
            <div className="text-center">
              <div className="relative h-20 w-20 mx-auto mb-6">
                <Image
                  src="/logo.png"
                  alt="Little Acres Ranch"
                  fill
                  className="object-contain drop-shadow-lg"
                />
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-gray-900">
                Ready to Transform Your Farm?
              </h2>
              <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
                Join Little Acres Ranch in modernizing farm operations with
                our comprehensive management system.
              </p>
              <Link href="/login">
                <Button size="lg" className="h-14 px-10 text-base bg-green-700 hover:bg-green-800 font-medium">
                  Access Your Dashboard
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t bg-gray-50 mt-16">
        <div className="container mx-auto px-6 lg:px-12 py-12 max-w-7xl">
          <div className="flex flex-col items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12">
                <Image
                  src="/logo.png"
                  alt="Little Acres Ranch"
                  fill
                  className="object-contain"
                />
              </div>
              <span className="font-bold text-lg">Little Acres Ranch</span>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Kuje, Abuja, Nigeria • Farm Management System
            </p>
            <p className="text-xs text-muted-foreground">
              © 2026 Little Acres Ranch. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
