"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ClipboardCheck,
  Plus,
  Calendar,
  Filter,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  XCircle,
  Package,
} from "lucide-react";
import { mockInventory, formatCurrency, formatDate } from "@/lib/mockData";

// Mock reconciliation data
const mockReconciliations = [
  {
    id: "rec-1",
    date: new Date("2026-05-14"),
    category: "FEED",
    itemsReconciled: 2,
    totalDiscrepancy: -75000,
    reconciledBy: "Farm Manager",
    status: "APPROVED",
    notes: "Found 3 bags of layer feed unaccounted for in storage area B",
  },
  {
    id: "rec-2",
    date: new Date("2026-05-10"),
    category: "MEDICINE",
    itemsReconciled: 3,
    totalDiscrepancy: 45000,
    reconciledBy: "Farm Manager",
    status: "APPROVED",
    notes: "Excess antibiotics discovered during stock check",
  },
  {
    id: "rec-3",
    date: new Date("2026-05-08"),
    category: "ALL",
    itemsReconciled: 5,
    totalDiscrepancy: -112500,
    reconciledBy: "Owner",
    status: "PENDING",
    notes: "Monthly full inventory reconciliation",
  },
  {
    id: "rec-4",
    date: new Date("2026-05-03"),
    category: "SUPPLIES",
    itemsReconciled: 1,
    totalDiscrepancy: 22500,
    reconciledBy: "Field Worker",
    status: "REJECTED",
    notes: "Egg crates count mismatch - needs re-verification",
  },
  {
    id: "rec-5",
    date: new Date("2026-04-28"),
    category: "FEED",
    itemsReconciled: 2,
    totalDiscrepancy: -50000,
    reconciledBy: "Farm Manager",
    status: "APPROVED",
    notes: "Feed stock adjustment after warehouse reorganization",
  },
];

// Stats calculation
const calculateStats = () => {
  const pendingItems = mockInventory.filter(
    (item) => item.currentStock < item.reorderLevel
  ).length;
  const totalDiscrepancy = mockReconciliations
    .filter((rec) => rec.status === "PENDING")
    .reduce((sum, rec) => sum + Math.abs(rec.totalDiscrepancy), 0);
  const lastReconciliation = mockReconciliations[0]?.date;
  const thisMonth = mockReconciliations.filter(
    (rec) => new Date(rec.date).getMonth() === new Date().getMonth()
  ).length;

  return {
    pendingItems,
    totalDiscrepancy,
    lastReconciliation,
    thisMonth,
  };
};

type ReconciliationItem = {
  itemId: string;
  itemName: string;
  category: string;
  expectedStock: number;
  actualStock: number;
  unit: string;
  unitCost: number;
};

export default function ReconciliationPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [reconciliationDate, setReconciliationDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [reconciliationItems, setReconciliationItems] = useState<
    ReconciliationItem[]
  >([]);
  const [notes, setNotes] = useState("");

  const stats = calculateStats();

  // Initialize reconciliation items based on selected category
  const initializeReconciliationItems = (category: string) => {
    const filteredInventory =
      category === "ALL"
        ? mockInventory
        : mockInventory.filter((item) => item.category === category);

    return filteredInventory.map((item) => ({
      itemId: item.id,
      itemName: item.item,
      category: item.category,
      expectedStock: item.currentStock,
      actualStock: item.currentStock,
      unit: item.unit,
      unitCost: item.unitCost,
    }));
  };

  const handleCategoryChange = (category: string | null) => {
    if (!category) return;
    setSelectedCategory(category);
    setReconciliationItems(initializeReconciliationItems(category));
  };

  const handleActualStockChange = (itemId: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setReconciliationItems((prev) =>
      prev.map((item) =>
        item.itemId === itemId ? { ...item, actualStock: numValue } : item
      )
    );
  };

  const calculateDiscrepancy = (item: ReconciliationItem) => {
    return item.actualStock - item.expectedStock;
  };

  const calculateValueDifference = (item: ReconciliationItem) => {
    const discrepancy = calculateDiscrepancy(item);
    return discrepancy * item.unitCost;
  };

  const handleSubmit = () => {
    // Here you would submit the reconciliation data
    console.log({
      date: reconciliationDate,
      category: selectedCategory,
      items: reconciliationItems,
      notes,
    });
    setIsDialogOpen(false);
    // Reset form
    setReconciliationDate(new Date().toISOString().split("T")[0]);
    setSelectedCategory("ALL");
    setReconciliationItems([]);
    setNotes("");
  };

  const filteredReconciliations = mockReconciliations.filter((rec) => {
    const categoryMatch =
      filterCategory === "ALL" || rec.category === filterCategory;
    const statusMatch = filterStatus === "ALL" || rec.status === filterStatus;
    return categoryMatch && statusMatch;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle className="mr-1 h-3 w-3" />
            Approved
          </Badge>
        );
      case "PENDING":
        return (
          <Badge variant="secondary" className="bg-amber-100 text-amber-800">
            <AlertCircle className="mr-1 h-3 w-3" />
            Pending Review
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="destructive">
            <XCircle className="mr-1 h-3 w-3" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      FEED: "bg-blue-100 text-blue-800",
      MEDICINE: "bg-purple-100 text-purple-800",
      EQUIPMENT: "bg-gray-100 text-gray-800",
      SUPPLIES: "bg-orange-100 text-orange-800",
      ALL: "bg-green-100 text-green-800",
    };

    return (
      <Badge variant="outline" className={colors[category] || ""}>
        {category}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-8 max-w-[1600px] mx-auto">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight">
              Stock Reconciliation
            </h1>
            <p className="text-muted-foreground text-base">
              Track and reconcile inventory discrepancies
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger
              render={
                <Button
                  className="bg-primary hover:bg-primary/90"
                />
              }
              onClick={() => {
                setReconciliationItems(
                  initializeReconciliationItems("ALL")
                );
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              New Reconciliation
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>New Stock Reconciliation</DialogTitle>
                <DialogDescription>
                  Compare expected stock levels with actual physical counts
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Date and Category Selection */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="reconciliation-date">
                      <Calendar className="inline h-3 w-3 mr-1" />
                      Reconciliation Date
                    </Label>
                    <Input
                      id="reconciliation-date"
                      type="date"
                      value={reconciliationDate}
                      onChange={(e) => setReconciliationDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      <Filter className="inline h-3 w-3 mr-1" />
                      Category Filter
                    </Label>
                    <Select
                      value={selectedCategory}
                      onValueChange={handleCategoryChange}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="ALL">All Categories</SelectItem>
                          <SelectItem value="FEED">Feed</SelectItem>
                          <SelectItem value="MEDICINE">Medicine</SelectItem>
                          <SelectItem value="EQUIPMENT">Equipment</SelectItem>
                          <SelectItem value="SUPPLIES">Supplies</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Reconciliation Table */}
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item Name</TableHead>
                        <TableHead className="text-center">Expected</TableHead>
                        <TableHead className="text-center">Actual</TableHead>
                        <TableHead className="text-center">
                          Discrepancy
                        </TableHead>
                        <TableHead className="text-right">
                          Value Difference
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reconciliationItems.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="text-center text-muted-foreground py-8"
                          >
                            <Package className="h-12 w-12 mx-auto mb-2 opacity-20" />
                            No items to reconcile
                          </TableCell>
                        </TableRow>
                      ) : (
                        reconciliationItems.map((item) => {
                          const discrepancy = calculateDiscrepancy(item);
                          const valueDiff = calculateValueDifference(item);
                          return (
                            <TableRow key={item.itemId}>
                              <TableCell className="font-medium">
                                <div>
                                  <div>{item.itemName}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {item.category}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                {item.expectedStock} {item.unit}
                              </TableCell>
                              <TableCell className="text-center">
                                <Input
                                  type="number"
                                  min="0"
                                  value={item.actualStock}
                                  onChange={(e) =>
                                    handleActualStockChange(
                                      item.itemId,
                                      e.target.value
                                    )
                                  }
                                  className="w-24 mx-auto text-center"
                                />
                              </TableCell>
                              <TableCell className="text-center">
                                <div
                                  className={`flex items-center justify-center gap-1 ${
                                    discrepancy > 0
                                      ? "text-green-600"
                                      : discrepancy < 0
                                        ? "text-red-600"
                                        : "text-muted-foreground"
                                  }`}
                                >
                                  {discrepancy > 0 ? (
                                    <TrendingUp className="h-3 w-3" />
                                  ) : discrepancy < 0 ? (
                                    <TrendingDown className="h-3 w-3" />
                                  ) : null}
                                  <span className="font-medium">
                                    {discrepancy > 0 ? "+" : ""}
                                    {discrepancy} {item.unit}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <span
                                  className={
                                    valueDiff > 0
                                      ? "text-green-600"
                                      : valueDiff < 0
                                        ? "text-red-600"
                                        : "text-muted-foreground"
                                  }
                                >
                                  {valueDiff > 0 ? "+" : ""}
                                  {formatCurrency(valueDiff)}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Notes Field */}
                <div className="space-y-2">
                  <Label htmlFor="notes">
                    Notes
                    <span className="text-xs text-muted-foreground ml-2">
                      (Explain any discrepancies found)
                    </span>
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="Describe the reasons for discrepancies, where items were found, or any issues encountered..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="min-h-24"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleSubmit} className="bg-primary">
                  <ClipboardCheck className="mr-2 h-4 w-4" />
                  Submit Reconciliation
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Items Needing Reconciliation
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-amber-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{stats.pendingItems}</div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-muted-foreground">
                  Below reorder level
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Discrepancy Value
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <TrendingDown className="h-4 w-4 text-red-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {formatCurrency(stats.totalDiscrepancy)}
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-muted-foreground">Pending review</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Last Reconciliation
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">
                {stats.lastReconciliation
                  ? formatDate(stats.lastReconciliation)
                  : "Never"}
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-muted-foreground">Most recent check</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Reconciled This Month
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{stats.thisMonth}</div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-muted-foreground">Completed checks</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Reconciliation History */}
        <Card className="border">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-lg">Reconciliation History</CardTitle>
                <CardDescription className="text-sm">
                  View and manage past stock reconciliations
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Select value={filterCategory} onValueChange={(v) => v !== null && setFilterCategory(v)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="ALL">All Categories</SelectItem>
                      <SelectItem value="FEED">Feed</SelectItem>
                      <SelectItem value="MEDICINE">Medicine</SelectItem>
                      <SelectItem value="EQUIPMENT">Equipment</SelectItem>
                      <SelectItem value="SUPPLIES">Supplies</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={(v) => v !== null && setFilterStatus(v)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="ALL">All Status</SelectItem>
                      <SelectItem value="APPROVED">Approved</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="REJECTED">Rejected</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-center">Items</TableHead>
                    <TableHead className="text-right">Discrepancy</TableHead>
                    <TableHead>Reconciled By</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReconciliations.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground py-8"
                      >
                        <ClipboardCheck className="h-12 w-12 mx-auto mb-2 opacity-20" />
                        No reconciliations found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredReconciliations.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell className="font-medium">
                          {formatDate(rec.date)}
                        </TableCell>
                        <TableCell>{getCategoryBadge(rec.category)}</TableCell>
                        <TableCell className="text-center">
                          {rec.itemsReconciled}
                        </TableCell>
                        <TableCell className="text-right">
                          <span
                            className={
                              rec.totalDiscrepancy > 0
                                ? "text-green-600"
                                : rec.totalDiscrepancy < 0
                                  ? "text-red-600"
                                  : "text-muted-foreground"
                            }
                          >
                            {rec.totalDiscrepancy > 0 ? "+" : ""}
                            {formatCurrency(rec.totalDiscrepancy)}
                          </span>
                        </TableCell>
                        <TableCell>{rec.reconciledBy}</TableCell>
                        <TableCell>{getStatusBadge(rec.status)}</TableCell>
                        <TableCell className="hidden lg:table-cell max-w-xs truncate text-muted-foreground text-sm">
                          {rec.notes}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
