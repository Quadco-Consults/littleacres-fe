"use client";

import { useState } from "react";
import { mockBatches, formatCurrency } from "@/lib/mockData";
import { mockInventory } from "@/lib/mockData";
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
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Plus,
  Save,
  Package,
  Pill,
  Egg,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { format } from "date-fns";

interface FeedEntry {
  batchId: string;
  batchCode: string;
  feedKg: number;
}

interface UsageEntry {
  itemId: string;
  itemName: string;
  quantity: number;
  purpose: string;
}

interface SavedLog {
  id: string;
  date: string;
  feedEntries: FeedEntry[];
  itemUsage: UsageEntry[];
  observations: string;
  totalFeedUsed: number;
}

export default function DailyLogPage() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [feedEntries, setFeedEntries] = useState<FeedEntry[]>(
    mockBatches.map((batch) => ({
      batchId: batch.id,
      batchCode: batch.batchCode,
      feedKg: 0,
    }))
  );
  const [itemUsage, setItemUsage] = useState<UsageEntry[]>([]);
  const [observations, setObservations] = useState("");
  const [saved, setSaved] = useState(false);
  const [savedLogs, setSavedLogs] = useState<SavedLog[]>([]);

  // Handle feed entry update
  const updateFeedEntry = (batchId: string, feedKg: number) => {
    setFeedEntries(
      feedEntries.map((entry) =>
        entry.batchId === batchId ? { ...entry, feedKg } : entry
      )
    );
  };

  // Add item usage
  const addItemUsage = () => {
    setItemUsage([
      ...itemUsage,
      {
        itemId: "",
        itemName: "",
        quantity: 0,
        purpose: "",
      },
    ]);
  };

  // Update item usage
  const updateItemUsage = (
    index: number,
    field: keyof UsageEntry,
    value: string | number
  ) => {
    setItemUsage(
      itemUsage.map((entry, i) => (i === index ? { ...entry, [field]: value } : entry))
    );
  };

  // Remove item usage
  const removeItemUsage = (index: number) => {
    setItemUsage(itemUsage.filter((_, i) => i !== index));
  };

  // Save daily log
  const handleSave = () => {
    const totalFeedUsed = feedEntries.reduce((sum, entry) => sum + entry.feedKg, 0);

    const newLog: SavedLog = {
      id: `log-${Date.now()}`,
      date: selectedDate,
      feedEntries: feedEntries.filter((e) => e.feedKg > 0),
      itemUsage: itemUsage.filter((e) => e.quantity > 0),
      observations,
      totalFeedUsed,
    };

    // Check if log for this date already exists
    const existingLogIndex = savedLogs.findIndex((log) => log.date === selectedDate);
    if (existingLogIndex >= 0) {
      // Update existing log
      setSavedLogs(
        savedLogs.map((log, index) => (index === existingLogIndex ? newLog : log))
      );
    } else {
      // Add new log
      setSavedLogs([newLog, ...savedLogs]);
    }

    console.log("Saving daily log:", newLog);

    // Show success message
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  // Load log for selected date
  const handleLoadLog = (date: string) => {
    const log = savedLogs.find((l) => l.date === date);
    if (log) {
      setSelectedDate(date);
      // Restore feed entries
      const restoredFeedEntries = mockBatches.map((batch) => {
        const savedEntry = log.feedEntries.find((e) => e.batchId === batch.id);
        return savedEntry || {
          batchId: batch.id,
          batchCode: batch.batchCode,
          feedKg: 0,
        };
      });
      setFeedEntries(restoredFeedEntries);
      setItemUsage(log.itemUsage);
      setObservations(log.observations);
    }
  };

  // Delete saved log
  const handleDeleteLog = (logId: string) => {
    if (confirm("Are you sure you want to delete this log?")) {
      setSavedLogs(savedLogs.filter((log) => log.id !== logId));
    }
  };

  // Calculate totals
  const totalFeedUsed = feedEntries.reduce((sum, entry) => sum + entry.feedKg, 0);
  const totalFeedCost = totalFeedUsed * 15000; // Assume ₦15,000 per 50kg bag

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Daily Activity Log</h1>
            <p className="text-muted-foreground mt-1">
              Record feed consumption, item usage, and farm observations
            </p>
          </div>
          {saved && (
            <div className="flex items-center gap-2 bg-green-100 text-green-700 px-4 py-2 rounded-lg">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">Log saved successfully!</span>
            </div>
          )}
        </div>

        {/* Date Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Select Date</CardTitle>
            <CardDescription>Choose the date for this activity log</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1 max-w-xs">
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={format(new Date(), "yyyy-MM-dd")}
                />
              </div>
              <Badge variant="outline" className="text-sm">
                {format(new Date(selectedDate), "EEEE, MMMM dd, yyyy")}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Feed Consumption */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-amber-600" />
                  Feed Consumption by Batch
                </CardTitle>
                <CardDescription>Record how much feed each batch consumed today</CardDescription>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Total Feed Used</div>
                <div className="text-2xl font-bold text-amber-700">{totalFeedUsed} kg</div>
                <div className="text-xs text-muted-foreground">
                  ≈ {formatCurrency(totalFeedCost)}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Batch Code</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Bird Count</TableHead>
                    <TableHead className="text-right">Feed (kg)</TableHead>
                    <TableHead className="text-right">Feed/Bird (g)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedEntries.map((entry) => {
                    const batch = mockBatches.find((b) => b.id === entry.batchId);
                    if (!batch) return null;

                    const feedPerBird = entry.feedKg > 0 ? (entry.feedKg * 1000) / batch.currentCount : 0;

                    return (
                      <TableRow key={entry.batchId}>
                        <TableCell className="font-medium">{entry.batchCode}</TableCell>
                        <TableCell>
                          <Badge variant={batch.type === "LAYER" ? "default" : "secondary"}>
                            {batch.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {batch.currentCount.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.1"
                            value={entry.feedKg || ""}
                            onChange={(e) =>
                              updateFeedEntry(entry.batchId, parseFloat(e.target.value) || 0)
                            }
                            className="max-w-[120px] text-right"
                            placeholder="0"
                          />
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {feedPerBird > 0 ? feedPerBird.toFixed(1) : "-"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Item Usage (Medicine, Equipment, Supplies) */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-blue-600" />
                  Item Usage & Consumption
                </CardTitle>
                <CardDescription>
                  Record medicine, equipment, and supply usage
                </CardDescription>
              </div>
              <Button onClick={addItemUsage} variant="outline" size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {itemUsage.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Pill className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No item usage recorded for this day</p>
                <p className="text-sm mt-1">Click "Add Item" to record usage</p>
              </div>
            ) : (
              <div className="space-y-4">
                {itemUsage.map((entry, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg bg-muted/30"
                  >
                    <div>
                      <Label htmlFor={`item-${index}`}>Item</Label>
                      <Select
                        value={entry.itemId}
                        onValueChange={(value) => {
                          if (value) {
                            const item = mockInventory.find((i) => i.id === value);
                            updateItemUsage(index, "itemId", value);
                            updateItemUsage(index, "itemName", item?.item || "");
                          }
                        }}
                      >
                        <SelectTrigger id={`item-${index}`}>
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                        <SelectContent>
                          {mockInventory.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.item} ({item.currentStock} {item.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor={`quantity-${index}`}>Quantity Used</Label>
                      <Input
                        id={`quantity-${index}`}
                        type="number"
                        min="0"
                        step="0.1"
                        value={entry.quantity || ""}
                        onChange={(e) =>
                          updateItemUsage(index, "quantity", parseFloat(e.target.value) || 0)
                        }
                        placeholder="0"
                      />
                    </div>

                    <div>
                      <Label htmlFor={`purpose-${index}`}>Purpose/Batch</Label>
                      <Input
                        id={`purpose-${index}`}
                        value={entry.purpose}
                        onChange={(e) => updateItemUsage(index, "purpose", e.target.value)}
                        placeholder="e.g., L-2026-001 vaccination"
                      />
                    </div>

                    <div className="flex items-end">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => removeItemUsage(index)}
                        className="w-full"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Observations & Notes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-600" />
              Daily Observations & Notes
            </CardTitle>
            <CardDescription>
              Record any important observations, health issues, or general notes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Enter any observations, health concerns, unusual behavior, weather conditions, or general notes about today's activities..."
              rows={6}
              className="resize-none"
            />
          </CardContent>
        </Card>

        {/* Summary & Save */}
        <Card className="border-2 border-primary/20 bg-gradient-to-r from-primary/5 to-background">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Daily Log Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Date</div>
                    <div className="font-medium">
                      {format(new Date(selectedDate), "MMM dd, yyyy")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Total Feed</div>
                    <div className="font-medium">{totalFeedUsed} kg</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Items Used</div>
                    <div className="font-medium">
                      {itemUsage.filter((e) => e.quantity > 0).length} items
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Batches Fed</div>
                    <div className="font-medium">
                      {feedEntries.filter((e) => e.feedKg > 0).length} batches
                    </div>
                  </div>
                </div>
              </div>
              <Button onClick={handleSave} size="lg" className="gap-2">
                <Save className="h-4 w-4" />
                Save Daily Log
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Saved Logs History */}
        {savedLogs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Saved Daily Logs</CardTitle>
              <CardDescription>Previously saved activity logs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Total Feed (kg)</TableHead>
                      <TableHead className="text-right">Items Used</TableHead>
                      <TableHead className="text-right">Batches Fed</TableHead>
                      <TableHead>Observations</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {savedLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {format(new Date(log.date), "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">{log.totalFeedUsed}</TableCell>
                        <TableCell className="text-right">{log.itemUsage.length}</TableCell>
                        <TableCell className="text-right">{log.feedEntries.length}</TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {log.observations || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleLoadLog(log.date)}
                            >
                              <FileText className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteLog(log.id)}
                            >
                              <AlertCircle className="h-3 w-3 text-red-600" />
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
        )}

        {/* Help Card */}
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-1">Daily Log Tips:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  <li>Record feed consumption for all active batches daily</li>
                  <li>Log medicine usage immediately after administration</li>
                  <li>Note any unusual behavior or health concerns in observations</li>
                  <li>This data helps track feed efficiency and inventory consumption</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
