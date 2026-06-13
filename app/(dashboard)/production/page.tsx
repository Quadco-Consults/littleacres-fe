"use client";

import { useState } from "react";
import { mockBatches, mockDashboardStats } from "@/lib/mockData";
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
import { Egg, TrendingUp, Calendar, Plus, Edit, Trash2 } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";

interface ProductionRecord {
  id: string;
  date: Date;
  batchId: string;
  batchCode: string;
  eggsCollected: number;
  brokenEggs: number;
  qualityGrade: "A" | "B" | "C";
  notes?: string;
}

export default function ProductionPage() {
  const [productionRecords, setProductionRecords] = useState<ProductionRecord[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<ProductionRecord | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    batchId: "",
    eggsCollected: "",
    brokenEggs: "",
    qualityGrade: "A" as "A" | "B" | "C",
    notes: "",
  });

  // Reset form
  const resetForm = () => {
    setFormData({
      date: format(new Date(), "yyyy-MM-dd"),
      batchId: "",
      eggsCollected: "",
      brokenEggs: "",
      qualityGrade: "A",
      notes: "",
    });
  };

  // Create production record
  const handleCreate = () => {
    const batch = mockBatches.find((b) => b.id === formData.batchId);
    if (!batch) return;

    const newRecord: ProductionRecord = {
      id: `prod-${Date.now()}`,
      date: new Date(formData.date),
      batchId: formData.batchId,
      batchCode: batch.batchCode,
      eggsCollected: parseInt(formData.eggsCollected),
      brokenEggs: parseInt(formData.brokenEggs),
      qualityGrade: formData.qualityGrade,
      notes: formData.notes,
    };

    setProductionRecords([newRecord, ...productionRecords]);
    setCreateDialogOpen(false);
    resetForm();
  };

  // Open edit dialog
  const handleOpenEdit = (record: ProductionRecord) => {
    setSelectedRecord(record);
    setFormData({
      date: format(record.date, "yyyy-MM-dd"),
      batchId: record.batchId,
      eggsCollected: record.eggsCollected.toString(),
      brokenEggs: record.brokenEggs.toString(),
      qualityGrade: record.qualityGrade,
      notes: record.notes || "",
    });
    setEditDialogOpen(true);
  };

  // Update production record
  const handleUpdate = () => {
    if (!selectedRecord) return;

    const batch = mockBatches.find((b) => b.id === formData.batchId);
    if (!batch) return;

    const updatedRecord: ProductionRecord = {
      ...selectedRecord,
      date: new Date(formData.date),
      batchId: formData.batchId,
      batchCode: batch.batchCode,
      eggsCollected: parseInt(formData.eggsCollected),
      brokenEggs: parseInt(formData.brokenEggs),
      qualityGrade: formData.qualityGrade,
      notes: formData.notes,
    };

    setProductionRecords(
      productionRecords.map((r) => (r.id === selectedRecord.id ? updatedRecord : r))
    );
    setEditDialogOpen(false);
    setSelectedRecord(null);
    resetForm();
  };

  // Delete production record
  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this production record?")) {
      setProductionRecords(productionRecords.filter((r) => r.id !== id));
    }
  };

  // Calculate production metrics
  const layerBatches = mockBatches.filter((b) => b.type === "LAYER");
  const totalLayers = layerBatches.reduce(
    (sum, b) => sum + b.currentCount,
    0
  );
  const todayEggs = mockDashboardStats.totalEggsToday;
  const hdp = totalLayers > 0 ? (todayEggs / totalLayers) * 100 : 0;

  // Calculate 7-day average
  const sevenDayAvg =
    mockDashboardStats.eggProductionTrend.reduce(
      (sum, day) => sum + day.eggs,
      0
    ) / mockDashboardStats.eggProductionTrend.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Egg Production</h1>
          <p className="text-muted-foreground mt-1">
            Monitor daily egg production and trends
          </p>
        </div>
        <Button className="gap-2" onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Record Production
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today's Eggs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <Egg className="h-5 w-5 text-primary" />
              {todayEggs.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              HDP %
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hdp.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Hen-Day Production
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              7-Day Average
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              {Math.round(sevenDayAvg).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Layers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalLayers.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {layerBatches.length} batches
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Production Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>7-Day Production Trend</CardTitle>
          <CardDescription>Daily egg production over the last week</CardDescription>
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

      {/* Production by Batch */}
      <Card>
        <CardHeader>
          <CardTitle>Production by Batch</CardTitle>
          <CardDescription>Egg production breakdown by layer batch</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Code</TableHead>
                <TableHead className="text-right">Birds</TableHead>
                <TableHead className="text-right">Today's Eggs</TableHead>
                <TableHead className="text-right">HDP %</TableHead>
                <TableHead className="text-right">Age (weeks)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {layerBatches.map((batch) => {
                const age = Math.floor(
                  (Date.now() - batch.arrivalDate.getTime()) /
                    (1000 * 60 * 60 * 24 * 7)
                );
                // Simulate eggs based on batch (oldest produces most)
                const batchEggs =
                  batch.batchCode === "L-2026-001"
                    ? 1650
                    : batch.batchCode === "L-2026-003"
                    ? 0
                    : 0;
                const batchHdp =
                  batch.currentCount > 0
                    ? (batchEggs / batch.currentCount) * 100
                    : 0;

                return (
                  <TableRow key={batch.id}>
                    <TableCell className="font-medium">
                      {batch.batchCode}
                    </TableCell>
                    <TableCell className="text-right">
                      {batch.currentCount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {batchEggs.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {batchHdp.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right">{age}w</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          batchEggs > 0 ? "default" : "secondary"
                        }
                      >
                        {batchEggs > 0 ? "Laying" : "Pre-laying"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Production Records Table */}
      {productionRecords.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Production Records</CardTitle>
            <CardDescription>Recent egg production entries</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead className="text-right">Eggs Collected</TableHead>
                  <TableHead className="text-right">Broken</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productionRecords.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{format(record.date, "MMM dd, yyyy")}</TableCell>
                    <TableCell className="font-medium">{record.batchCode}</TableCell>
                    <TableCell className="text-right font-medium">
                      {record.eggsCollected.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-red-600">
                      {record.brokenEggs}
                    </TableCell>
                    <TableCell>
                      <Badge variant={record.qualityGrade === "A" ? "default" : "secondary"}>
                        Grade {record.qualityGrade}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {record.notes || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenEdit(record)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(record.id)}
                        >
                          <Trash2 className="h-3 w-3 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Production Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Record Production
            </DialogTitle>
            <DialogDescription>
              Add a new egg production record for a batch
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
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
              <Label htmlFor="create-batch">Batch *</Label>
              <Select
                value={formData.batchId}
                onValueChange={(value) => setFormData({ ...formData, batchId: value || "" })}
              >
                <SelectTrigger id="create-batch">
                  <SelectValue placeholder="Select batch" />
                </SelectTrigger>
                <SelectContent>
                  {layerBatches.map((batch) => (
                    <SelectItem key={batch.id} value={batch.id}>
                      {batch.batchCode} ({batch.currentCount} birds)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-eggs">Eggs Collected *</Label>
                <Input
                  id="create-eggs"
                  type="number"
                  min="0"
                  value={formData.eggsCollected}
                  onChange={(e) => setFormData({ ...formData, eggsCollected: e.target.value })}
                  placeholder="e.g., 1650"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-broken">Broken Eggs</Label>
                <Input
                  id="create-broken"
                  type="number"
                  min="0"
                  value={formData.brokenEggs}
                  onChange={(e) => setFormData({ ...formData, brokenEggs: e.target.value })}
                  placeholder="e.g., 5"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-grade">Quality Grade *</Label>
              <Select
                value={formData.qualityGrade}
                onValueChange={(value) =>
                  value && setFormData({ ...formData, qualityGrade: value as "A" | "B" | "C" })
                }
              >
                <SelectTrigger id="create-grade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Grade A (Premium)</SelectItem>
                  <SelectItem value="B">Grade B (Standard)</SelectItem>
                  <SelectItem value="C">Grade C (Low)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-notes">Notes (Optional)</Label>
              <Textarea
                id="create-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any observations or notes..."
                rows={2}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={!formData.date || !formData.batchId || !formData.eggsCollected}
              >
                Record Production
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Production Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-primary" />
              Edit Production Record
            </DialogTitle>
            <DialogDescription>
              Update production record details
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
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
              <Label htmlFor="edit-batch">Batch *</Label>
              <Select
                value={formData.batchId}
                onValueChange={(value) => setFormData({ ...formData, batchId: value || "" })}
              >
                <SelectTrigger id="edit-batch">
                  <SelectValue placeholder="Select batch" />
                </SelectTrigger>
                <SelectContent>
                  {layerBatches.map((batch) => (
                    <SelectItem key={batch.id} value={batch.id}>
                      {batch.batchCode} ({batch.currentCount} birds)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-eggs">Eggs Collected *</Label>
                <Input
                  id="edit-eggs"
                  type="number"
                  min="0"
                  value={formData.eggsCollected}
                  onChange={(e) => setFormData({ ...formData, eggsCollected: e.target.value })}
                  placeholder="e.g., 1650"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-broken">Broken Eggs</Label>
                <Input
                  id="edit-broken"
                  type="number"
                  min="0"
                  value={formData.brokenEggs}
                  onChange={(e) => setFormData({ ...formData, brokenEggs: e.target.value })}
                  placeholder="e.g., 5"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-grade">Quality Grade *</Label>
              <Select
                value={formData.qualityGrade}
                onValueChange={(value) =>
                  value && setFormData({ ...formData, qualityGrade: value as "A" | "B" | "C" })
                }
              >
                <SelectTrigger id="edit-grade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Grade A (Premium)</SelectItem>
                  <SelectItem value="B">Grade B (Standard)</SelectItem>
                  <SelectItem value="C">Grade C (Low)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes (Optional)</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any observations or notes..."
                rows={2}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleUpdate}
                disabled={!formData.date || !formData.batchId || !formData.eggsCollected}
              >
                Update Record
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
