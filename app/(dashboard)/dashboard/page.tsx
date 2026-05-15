"use client";

import {
  mockEnhancedDashboardStats,
  mockFinancialSummary,
  mockDashboardStats,
  formatCurrency,
} from "@/lib/mockData";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Egg,
  Activity,
  Plus,
  FileText,
  ShoppingCart,
  Package,
  AlertCircle,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const stats = mockEnhancedDashboardStats;
  const financial = mockFinancialSummary;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-8 max-w-[1600px] mx-auto">
        {/* Header Section - Clean and minimal */}
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-base">
            Farm performance overview and key metrics
          </p>
        </div>

        {/* Financial KPI Cards - Primary Focus with modern minimal design */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Revenue Card */}
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Monthly Revenue
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(stats.stats.revenue.current)}
              </div>
              <div className="flex items-center gap-1 text-xs">
                <TrendingUp className="h-3 w-3 text-green-600" />
                <span className="text-green-600 font-medium">
                  +{stats.stats.revenue.change}%
                </span>
                <span className="text-muted-foreground">vs last month</span>
              </div>
            </CardContent>
          </Card>

          {/* Profit Card */}
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Net Profit
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-blue-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(stats.stats.profit.current)}
              </div>
              <div className="flex items-center gap-1 text-xs">
                <TrendingUp className="h-3 w-3 text-blue-600" />
                <span className="text-blue-600 font-medium">
                  +{stats.stats.profit.change}%
                </span>
                <span className="text-muted-foreground">
                  {stats.profitMargin.toFixed(1)}% margin
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Production Card */}
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Weekly Production
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Egg className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {stats.stats.production.current.toLocaleString()}
              </div>
              <div className="flex items-center gap-1 text-xs">
                <TrendingUp className="h-3 w-3 text-amber-600" />
                <span className="text-amber-600 font-medium">
                  +{stats.stats.production.change}%
                </span>
                <span className="text-muted-foreground">
                  {stats.totalEggsToday} today
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Efficiency Card */}
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  HDP Efficiency
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-purple-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {stats.stats.efficiency.current}%
              </div>
              <div className="flex items-center gap-1 text-xs">
                <TrendingUp className="h-3 w-3 text-purple-600" />
                <span className="text-purple-600 font-medium">
                  +{stats.stats.efficiency.change}%
                </span>
                <span className="text-muted-foreground">
                  {stats.totalActiveBirds.toLocaleString()} birds
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions - Minimal design */}
        <Card className="border">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Plus className="h-4 w-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription className="text-sm">
                  Common farm management tasks
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Button
                variant="outline"
                className="h-auto py-3 px-4 justify-start hover:bg-muted"
              >
                <FileText className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">Log Daily Entry</div>
                  <div className="text-xs text-muted-foreground">
                    Record today's data
                  </div>
                </div>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-3 px-4 justify-start hover:bg-muted"
              >
                <ShoppingCart className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">Record Sale</div>
                  <div className="text-xs text-muted-foreground">
                    Add egg or bird sale
                  </div>
                </div>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-3 px-4 justify-start hover:bg-muted"
              >
                <Package className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">New Procurement</div>
                  <div className="text-xs text-muted-foreground">
                    Order feed or supplies
                  </div>
                </div>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-3 px-4 justify-start hover:bg-muted"
              >
                <AlertCircle className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">View Alerts</div>
                  <div className="text-xs text-muted-foreground">
                    {mockDashboardStats.alerts.length} pending
                  </div>
                </div>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Revenue & Profit Trend - Clean minimal charts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Revenue & Profit Trend</CardTitle>
              <CardDescription className="text-sm">
                5-month financial performance
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={financial.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="month"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    tickFormatter={(value) =>
                      `₦${(value / 1000000).toFixed(0)}M`
                    }
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(value as number)}
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                    name="Revenue"
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    name="Profit"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Expense Breakdown</CardTitle>
              <CardDescription className="text-sm">
                This month's expenses by category
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={financial.expensesByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="category"
                    stroke="#94a3b8"
                    fontSize={11}
                    angle={-12}
                    textAnchor="end"
                    height={80}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    tickFormatter={(value) =>
                      `₦${(value / 1000000).toFixed(1)}M`
                    }
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(value as number)}
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="amount" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Egg Production & Alerts */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="border lg:col-span-2">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Weekly Egg Production</CardTitle>
              <CardDescription className="text-sm">
                Daily egg collection (last 7 days)
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={mockDashboardStats.eggProductionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="eggs" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-amber-700" />
                </div>
                <div>
                  <CardTitle className="text-lg">Alerts</CardTitle>
                  <CardDescription className="text-sm">
                    Important updates
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {mockDashboardStats.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-3 rounded-lg border bg-amber-50 border-amber-200"
                >
                  <Badge
                    variant="secondary"
                    className="mb-2 bg-amber-600 text-white text-xs"
                  >
                    {alert.type}
                  </Badge>
                  <p className="text-xs text-foreground leading-relaxed">
                    {alert.message}
                  </p>
                </div>
              ))}

              <Button variant="outline" className="w-full text-sm">
                View All Alerts
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
