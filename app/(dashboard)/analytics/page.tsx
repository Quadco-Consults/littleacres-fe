"use client";

import { mockDashboardStats, mockBatches } from "@/lib/mockData";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { format } from "date-fns";
import { TrendingDown, TrendingUp, Activity, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  // Calculate metrics
  const totalBirds = mockBatches.reduce((sum, b) => sum + b.currentCount, 0);
  const totalMortality = mockBatches.reduce(
    (sum, b) => sum + (b.initialCount - b.currentCount),
    0
  );
  const avgMortality = (totalMortality / mockBatches.reduce((sum, b) => sum + b.initialCount, 0)) * 100;

  // Feed efficiency data
  const feedData = mockDashboardStats.feedConsumptionTrend.map((day, idx) => ({
    ...day,
    eggs: mockDashboardStats.eggProductionTrend[idx]?.eggs || 0,
    efficiency: mockDashboardStats.eggProductionTrend[idx]?.eggs
      ? (day.feed / mockDashboardStats.eggProductionTrend[idx].eggs * 1000).toFixed(1)
      : 0,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground mt-1">
          Performance metrics and trends analysis
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Birds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalBirds.toLocaleString()}
            </div>
            <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3" />
              <span>Healthy population</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Mortality Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mockDashboardStats.mortalityRate}%
            </div>
            <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
              <TrendingDown className="h-3 w-3" />
              <span>Within normal range</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Feed Efficiency
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">125g</div>
            <p className="text-xs text-muted-foreground mt-1">
              Feed per egg (avg)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Batches
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mockDashboardStats.activeBatchCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              All operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mortality Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Mortality Trend</CardTitle>
            <CardDescription>Daily mortality rate over 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockDashboardStats.mortalityTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => format(new Date(value), "MMM dd")}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={(value) =>
                    format(new Date(value), "MMMM dd, yyyy")
                  }
                />
                <Line
                  type="monotone"
                  dataKey="mortality"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: "#ef4444" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Feed Consumption */}
        <Card>
          <CardHeader>
            <CardTitle>Feed Consumption</CardTitle>
            <CardDescription>Daily feed usage (kg) over 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={mockDashboardStats.feedConsumptionTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => format(new Date(value), "MMM dd")}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={(value) =>
                    format(new Date(value), "MMMM dd, yyyy")
                  }
                />
                <Bar dataKey="feedKg" fill="#1F7A3A" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Egg Production Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Egg Production</CardTitle>
            <CardDescription>Daily egg count over 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockDashboardStats.eggProductionTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => format(new Date(value), "MMM dd")}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={(value) =>
                    format(new Date(value), "MMMM dd, yyyy")
                  }
                />
                <Line
                  type="monotone"
                  dataKey="eggs"
                  stroke="#1F7A3A"
                  strokeWidth={2}
                  dot={{ fill: "#1F7A3A" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Feed Efficiency */}
        <Card>
          <CardHeader>
            <CardTitle>Feed Efficiency</CardTitle>
            <CardDescription>Feed vs Eggs produced (7-day view)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={feedData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => format(new Date(value), "MMM dd")}
                />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip
                  labelFormatter={(value) =>
                    format(new Date(value), "MMMM dd, yyyy")
                  }
                />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="feedKg"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  name="Feed (kg)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="eggs"
                  stroke="#1F7A3A"
                  strokeWidth={2}
                  name="Eggs"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Active Alerts
          </CardTitle>
          <CardDescription>
            Important notifications requiring attention
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {mockDashboardStats.alerts.map((alert, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg border bg-muted/50"
              >
                <Activity className="h-5 w-5 text-amber-500 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium">{alert.type}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {alert.message}
                  </p>
                  <Badge variant="secondary" className="mt-2">
                    {alert.severity}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
