"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import {
  getMockBatchById,
  calculateBatchAge,
  formatCurrency,
  formatDate,
} from "@/lib/mockData";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Bird,
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  AlertTriangle,
  Edit,
  FileText,
  Syringe,
  ArrowLeft,
  Egg,
  Scale,
  Package,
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

export default function BatchDetailsPage() {
  const params = useParams();
  const batchId = params.id as string;
  const batch = getMockBatchById(batchId);

  if (!batch) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
        <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Batch Not Found
              </CardTitle>
              <CardDescription>
                The batch you're looking for doesn't exist or has been removed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/batches">
                <Button variant="outline" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Batches
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const age = calculateBatchAge(batch.arrivalDate);
  const totalMortality = batch.initialCount - batch.currentCount;
  const mortalityPercent = (totalMortality / batch.initialCount) * 100;
  const totalInvestment = batch.initialCount * batch.costPerBird;

  // Calculate performance metrics for layers
  const isLayer = batch.type === "LAYER";
  const recentLogs = batch.dailyLogs?.slice(0, 7) || [];

  // Calculate FCR and HDP% for last 7 days (layers only)
  let avgHDP = 0;
  let totalFeed = 0;
  let totalEggs = 0;

  if (isLayer && recentLogs.length > 0) {
    recentLogs.forEach(log => {
      totalFeed += log.feedKg;
      totalEggs += log.eggsCollected || 0;
    });

    // HDP% = (total eggs / (birds * days)) * 100
    avgHDP = (totalEggs / (batch.currentCount * recentLogs.length)) * 100;
  }

  // Production chart data (last 7 days)
  const productionChartData = recentLogs
    .slice()
    .reverse()
    .map((log) => ({
      date: format(log.date, "MMM dd"),
      eggs: log.eggsCollected || 0,
      mortality: log.mortality,
      hdp: log.eggsCollected
        ? ((log.eggsCollected / batch.currentCount) * 100).toFixed(1)
        : 0,
    }));

  // Feed consumption chart data
  const feedChartData = recentLogs
    .slice()
    .reverse()
    .map((log) => ({
      date: format(log.date, "MMM dd"),
      feed: log.feedKg,
      feedPerBird: ((log.feedKg * 1000) / batch.currentCount).toFixed(0),
    }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4">
          <Link href="/batches">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <Separator orientation="vertical" className="h-8" />
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Bird className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">
                  {batch.batchCode}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {batch.breed} • {age.weeks} weeks, {age.days} days old
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={batch.type === "LAYER" ? "default" : "secondary"}
              className="text-sm px-3 py-1"
            >
              {batch.type}
            </Badge>
            <Badge
              variant={batch.status === "ACTIVE" ? "default" : "secondary"}
              className="text-sm px-3 py-1"
            >
              {batch.status}
            </Badge>
          </div>
        </div>

        {/* Quick Stats Overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Initial Count
                </CardTitle>
                <Bird className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {batch.initialCount.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formatDate(batch.arrivalDate)}
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Current Count
                </CardTitle>
                <Activity className="h-4 w-4 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">
                {batch.currentCount.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Active birds
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Mortality
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-700">
                {totalMortality.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {mortalityPercent.toFixed(2)}% mortality rate
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Cost per Bird
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(batch.costPerBird)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Initial purchase price
              </p>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Investment
                </CardTitle>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(totalInvestment)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Initial purchase cost
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Quick Actions</CardTitle>
            <CardDescription>Common tasks for this batch</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Button variant="outline" className="h-auto py-3 px-4 justify-start">
                <Edit className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">Edit Batch</div>
                  <div className="text-xs text-muted-foreground">
                    Update details
                  </div>
                </div>
              </Button>
              <Button variant="outline" className="h-auto py-3 px-4 justify-start">
                <FileText className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">Record Mortality</div>
                  <div className="text-xs text-muted-foreground">
                    Log daily deaths
                  </div>
                </div>
              </Button>
              {isLayer && (
                <Button variant="outline" className="h-auto py-3 px-4 justify-start">
                  <Egg className="h-4 w-4 mr-3 text-muted-foreground" />
                  <div className="text-left">
                    <div className="text-sm font-medium">Record Production</div>
                    <div className="text-xs text-muted-foreground">
                      Log egg collection
                    </div>
                  </div>
                </Button>
              )}
              <Button variant="outline" className="h-auto py-3 px-4 justify-start">
                <Package className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">Record Feed</div>
                  <div className="text-xs text-muted-foreground">
                    Log feed usage
                  </div>
                </div>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tabbed Content */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="health">Health & Vaccination</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Batch Information */}
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-lg">Batch Information</CardTitle>
                  <CardDescription>Basic details and supplier info</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Batch Code</p>
                      <p className="font-medium">{batch.batchCode}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Type</p>
                      <p className="font-medium">{batch.type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Breed</p>
                      <p className="font-medium">{batch.breed}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Age</p>
                      <p className="font-medium">
                        {age.weeks}w {age.days}d ({age.totalDays} days)
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Arrival Date</p>
                      <p className="font-medium">{formatDate(batch.arrivalDate)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Supplier</p>
                      <p className="font-medium">{batch.supplier}</p>
                    </div>
                  </div>
                  {batch.notes && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Notes</p>
                      <p className="text-sm bg-muted p-3 rounded-md">{batch.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Current Status */}
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-lg">Current Status</CardTitle>
                  <CardDescription>Real-time batch metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                      <span className="text-sm font-medium">Initial Birds</span>
                      <span className="text-lg font-bold">
                        {batch.initialCount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-green-50 border border-green-200">
                      <span className="text-sm font-medium text-green-900">
                        Current Birds
                      </span>
                      <span className="text-lg font-bold text-green-700">
                        {batch.currentCount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <span className="text-sm font-medium text-amber-900">
                        Total Deaths
                      </span>
                      <span className="text-lg font-bold text-amber-700">
                        {totalMortality.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                      <span className="text-sm font-medium">Survival Rate</span>
                      <span className="text-lg font-bold text-primary">
                        {(100 - mortalityPercent).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Financial Summary */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-lg">Financial Summary</CardTitle>
                <CardDescription>Investment and cost breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Cost per Bird
                    </p>
                    <p className="text-xl font-bold">
                      {formatCurrency(batch.costPerBird)}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Initial Investment
                    </p>
                    <p className="text-xl font-bold">
                      {formatCurrency(totalInvestment)}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Current Value
                    </p>
                    <p className="text-xl font-bold">
                      {formatCurrency(batch.currentCount * batch.costPerBird)}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Loss from Mortality
                    </p>
                    <p className="text-xl font-bold text-destructive">
                      {formatCurrency(totalMortality * batch.costPerBird)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-4">
            {isLayer ? (
              <>
                {/* Performance Metrics */}
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="border hover:shadow-md transition-all duration-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                          Avg HDP% (7 days)
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 text-primary" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-primary">
                        {avgHDP.toFixed(1)}%
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Hen-day production rate
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border hover:shadow-md transition-all duration-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                          Total Eggs (7 days)
                        </CardTitle>
                        <Egg className="h-4 w-4 text-amber-600" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-amber-700">
                        {totalEggs.toLocaleString()}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(totalEggs / 30).toFixed(0)} crates
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border hover:shadow-md transition-all duration-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                          Avg Feed per Bird
                        </CardTitle>
                        <Package className="h-4 w-4 text-green-600" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-700">
                        {((totalFeed * 1000) / (batch.currentCount * recentLogs.length)).toFixed(0)}g
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Per bird per day
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Production Chart */}
                <Card className="border">
                  <CardHeader>
                    <CardTitle className="text-lg">Egg Production Trend</CardTitle>
                    <CardDescription>Daily egg collection (last 7 days)</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={productionChartData}>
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

                {/* HDP Trend */}
                <Card className="border">
                  <CardHeader>
                    <CardTitle className="text-lg">HDP% Trend</CardTitle>
                    <CardDescription>
                      Hen-day production percentage (last 7 days)
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={productionChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                          dataKey="date"
                          stroke="#94a3b8"
                          fontSize={12}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={12}
                          tickLine={false}
                          domain={[0, 100]}
                        />
                        <Tooltip
                          formatter={(value) => `${value}%`}
                          contentStyle={{
                            backgroundColor: "white",
                            border: "1px solid #e2e8f0",
                            borderRadius: "6px",
                            fontSize: "12px",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="hdp"
                          stroke="#1F7A3A"
                          strokeWidth={2}
                          dot={{ fill: "#1F7A3A", r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-lg">Broiler Performance</CardTitle>
                  <CardDescription>
                    Performance metrics for broiler batches
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Scale className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      Weight tracking and FCR metrics coming soon
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Feed Consumption */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-lg">Feed Consumption</CardTitle>
                <CardDescription>Daily feed usage (last 7 days)</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={feedChartData}>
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
                    <Bar dataKey="feed" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-4">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-lg">Daily Log History</CardTitle>
                <CardDescription>
                  Recent daily entries for this batch ({recentLogs.length} records)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recentLogs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Mortality</TableHead>
                          <TableHead className="text-right">Feed (kg)</TableHead>
                          {isLayer && (
                            <>
                              <TableHead className="text-right">Eggs</TableHead>
                              <TableHead className="text-right">HDP%</TableHead>
                            </>
                          )}
                          <TableHead>Observations</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentLogs.map((log) => {
                          const hdp = log.eggsCollected
                            ? ((log.eggsCollected / batch.currentCount) * 100).toFixed(1)
                            : "0";
                          return (
                            <TableRow key={log.id}>
                              <TableCell className="font-medium">
                                {format(log.date, "dd-MMM-yyyy")}
                              </TableCell>
                              <TableCell className="text-right">
                                <span
                                  className={
                                    log.mortality > 2
                                      ? "text-destructive font-medium"
                                      : ""
                                  }
                                >
                                  {log.mortality}
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                {log.feedKg.toLocaleString()}
                              </TableCell>
                              {isLayer && (
                                <>
                                  <TableCell className="text-right">
                                    {log.eggsCollected?.toLocaleString() || 0}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Badge variant="outline">{hdp}%</Badge>
                                  </TableCell>
                                </>
                              )}
                              <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                                {log.observations || "-"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      No daily logs recorded yet
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Health & Vaccination Tab */}
          <TabsContent value="health" className="space-y-4">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Syringe className="h-5 w-5 text-primary" />
                  Vaccination Schedule
                </CardTitle>
                <CardDescription>
                  Health records and vaccination tracking
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Syringe className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Vaccination tracking coming soon
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Schedule and track vaccinations for this batch
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border">
              <CardHeader>
                <CardTitle className="text-lg">Health Observations</CardTitle>
                <CardDescription>
                  Recent health notes from daily logs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-lg bg-muted/50 border"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">
                          {format(log.date, "dd-MMM-yyyy")}
                        </span>
                        {log.mortality > 2 && (
                          <Badge variant="destructive" className="text-xs">
                            High Mortality
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {log.observations || "No observations recorded"}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
