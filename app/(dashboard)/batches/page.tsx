"use client";

import { useState } from "react";
import { mockBatches, calculateBatchAge, formatCurrency } from "@/lib/mockData";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Bird, Plus, Edit, Trash2, Eye } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";
import { ImageUpload } from "@/components/ui/image-upload";

export default function ActiveBatchesPage() {
  const [batches, setBatches] = useState(mockBatches);
  const [showNewBatchDialog, setShowNewBatchDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);

  // New batch form state
  const [newBatch, setNewBatch] = useState({
    type: "LAYER" as "LAYER" | "BROILER",
    breed: "",
    arrivalDate: format(new Date(), "yyyy-MM-dd"),
    initialCount: "",
    supplier: "",
    costPerBird: "",
    notes: "",
    image: "" as string | null,
  });

  // Edit batch form state
  const [editBatch, setEditBatch] = useState({
    type: "LAYER" as "LAYER" | "BROILER",
    breed: "",
    arrivalDate: "",
    initialCount: "",
    currentCount: "",
    supplier: "",
    costPerBird: "",
    notes: "",
    image: "" as string | null,
  });

  const handleCreateBatch = () => {
    const year = new Date(newBatch.arrivalDate).getFullYear();
    const typePrefix = newBatch.type === "LAYER" ? "L" : "B";
    const count = batches.filter(b => b.type === newBatch.type).length + 1;
    const batchCode = `${typePrefix}-${year}-${String(count).padStart(3, "0")}`;

    const batch = {
      id: `batch-${Date.now()}`,
      batchCode,
      type: newBatch.type,
      breed: newBatch.breed,
      arrivalDate: new Date(newBatch.arrivalDate),
      initialCount: parseInt(newBatch.initialCount),
      currentCount: parseInt(newBatch.initialCount),
      status: "ACTIVE" as const,
      supplier: newBatch.supplier,
      costPerBird: parseFloat(newBatch.costPerBird),
      notes: newBatch.notes || "",
      supplierId: "supplier-temp",
      createdAt: new Date(),
      updatedAt: new Date(),
      _count: { dailyLogs: 0 },
      dailyLogs: [],
    };

    setBatches([batch, ...batches]);
    setShowNewBatchDialog(false);

    // Reset form
    setNewBatch({
      type: "LAYER",
      breed: "",
      arrivalDate: format(new Date(), "yyyy-MM-dd"),
      initialCount: "",
      supplier: "",
      costPerBird: "",
      notes: "",
      image: "" as string | null,
    });
  };

  // Open edit dialog
  const handleOpenEdit = (batch: any) => {
    setSelectedBatch(batch);
    setEditBatch({
      type: batch.type,
      breed: batch.breed,
      arrivalDate: format(batch.arrivalDate, "yyyy-MM-dd"),
      initialCount: batch.initialCount.toString(),
      currentCount: batch.currentCount.toString(),
      supplier: batch.supplier,
      costPerBird: batch.costPerBird.toString(),
      notes: batch.notes || "",
      image: "" as string | null,
    });
    setShowEditDialog(true);
  };

  // Update batch
  const handleUpdateBatch = () => {
    if (!selectedBatch) return;

    const updatedBatch = {
      ...selectedBatch,
      type: editBatch.type,
      breed: editBatch.breed,
      arrivalDate: new Date(editBatch.arrivalDate),
      initialCount: parseInt(editBatch.initialCount),
      currentCount: parseInt(editBatch.currentCount),
      supplier: editBatch.supplier,
      costPerBird: parseFloat(editBatch.costPerBird),
      notes: editBatch.notes || "",
      updatedAt: new Date(),
    };

    setBatches(batches.map(b => b.id === selectedBatch.id ? updatedBatch : b));
    setShowEditDialog(false);
    setSelectedBatch(null);
  };

  // Delete batch
  const handleDeleteBatch = (batchId: string, batchCode: string) => {
    if (confirm(`Are you sure you want to delete batch ${batchCode}? This action cannot be undone.`)) {
      setBatches(batches.filter(b => b.id !== batchId));
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Active Batches</h1>
          <p className="text-muted-foreground mt-1">
            Monitor all active poultry batches
          </p>
        </div>
        <Button className="gap-2" onClick={() => setShowNewBatchDialog(true)}>
          <Plus className="h-4 w-4" />
          New Batch
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Birds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {batches.reduce(
                (sum, batch) => sum + batch.currentCount,
                0
              ).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {batches.length} batches
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Layers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {batches
                .filter((b) => b.type === "LAYER")
                .reduce((sum, batch) => sum + batch.currentCount, 0)
                .toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {batches.filter((b) => b.type === "LAYER").length} batches
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Broilers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {batches
                .filter((b) => b.type === "BROILER")
                .reduce((sum, batch) => sum + batch.currentCount, 0)
                .toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {batches.filter((b) => b.type === "BROILER").length} batch
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Batches Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Batches</CardTitle>
          <CardDescription>
            Complete list of active poultry batches
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch Code</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead className="text-right">Initial Count</TableHead>
                  <TableHead className="text-right">Current Count</TableHead>
                  <TableHead className="text-right">Mortality</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((batch) => {
                  const age = calculateBatchAge(batch.arrivalDate);
                  const mortality =
                    batch.initialCount - batch.currentCount;
                  const mortalityPercent =
                    (mortality / batch.initialCount) * 100;

                  return (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Bird className="h-4 w-4 text-primary" />
                          {batch.batchCode}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            batch.type === "LAYER" ? "default" : "secondary"
                          }
                        >
                          {batch.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {age.weeks}w {age.days}d
                      </TableCell>
                      <TableCell className="text-right">
                        {batch.initialCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {batch.currentCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div>
                          {mortality.toLocaleString()}
                          <span className="text-xs text-muted-foreground ml-1">
                            ({mortalityPercent.toFixed(1)}%)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            batch.status === "ACTIVE" ? "default" : "secondary"
                          }
                        >
                          {batch.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/batches/${batch.id}`}>
                            <Button size="sm" variant="ghost">
                              <Eye className="h-3 w-3" />
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEdit(batch)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteBatch(batch.id, batch.batchCode)}
                          >
                            <Trash2 className="h-3 w-3 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* New Batch Dialog */}
      <Dialog open={showNewBatchDialog} onOpenChange={setShowNewBatchDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Create New Batch
            </DialogTitle>
            <DialogDescription>
              Register a new poultry batch arrival
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Batch Photo */}
            <div className="flex justify-center">
              <ImageUpload
                value={newBatch.image || undefined}
                onChange={(value) => setNewBatch({ ...newBatch, image: value })}
                variant="wide"
                label="Batch Photo (Optional)"
                description="Upload a photo of this batch"
                maxSizeMB={5}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="type">Type *</Label>
                <Select
                  value={newBatch.type}
                  onValueChange={(value) =>
                    setNewBatch({ ...newBatch, type: value as "LAYER" | "BROILER" })
                  }
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LAYER">Layer</SelectItem>
                    <SelectItem value="BROILER">Broiler</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="breed">Breed *</Label>
                <Input
                  id="breed"
                  value={newBatch.breed}
                  onChange={(e) => setNewBatch({ ...newBatch, breed: e.target.value })}
                  placeholder="e.g., ISA Brown"
                />
              </div>

              <div>
                <Label htmlFor="arrivalDate">Arrival Date *</Label>
                <Input
                  id="arrivalDate"
                  type="date"
                  value={newBatch.arrivalDate}
                  onChange={(e) => setNewBatch({ ...newBatch, arrivalDate: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="initialCount">Initial Count *</Label>
                <Input
                  id="initialCount"
                  type="number"
                  value={newBatch.initialCount}
                  onChange={(e) => setNewBatch({ ...newBatch, initialCount: e.target.value })}
                  placeholder="e.g., 1000"
                />
              </div>

              <div>
                <Label htmlFor="supplier">Supplier *</Label>
                <Input
                  id="supplier"
                  value={newBatch.supplier}
                  onChange={(e) => setNewBatch({ ...newBatch, supplier: e.target.value })}
                  placeholder="e.g., Zartech Farms"
                />
              </div>

              <div>
                <Label htmlFor="costPerBird">Cost per Bird (₦) *</Label>
                <Input
                  id="costPerBird"
                  type="number"
                  step="0.01"
                  value={newBatch.costPerBird}
                  onChange={(e) => setNewBatch({ ...newBatch, costPerBird: e.target.value })}
                  placeholder="e.g., 450"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={newBatch.notes}
                onChange={(e) => setNewBatch({ ...newBatch, notes: e.target.value })}
                placeholder="Additional notes about this batch..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowNewBatchDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateBatch}
                disabled={
                  !newBatch.breed ||
                  !newBatch.initialCount ||
                  !newBatch.supplier ||
                  !newBatch.costPerBird
                }
              >
                Create Batch
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Batch Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-primary" />
              Edit Batch {selectedBatch?.batchCode}
            </DialogTitle>
            <DialogDescription>
              Update batch information and current count
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Batch Photo */}
            <div className="flex justify-center">
              <ImageUpload
                value={editBatch.image || undefined}
                onChange={(value) => setEditBatch({ ...editBatch, image: value })}
                variant="wide"
                label="Batch Photo (Optional)"
                description="Upload a photo of this batch"
                maxSizeMB={5}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-type">Type *</Label>
                <Select
                  value={editBatch.type}
                  onValueChange={(value) =>
                    setEditBatch({ ...editBatch, type: value as "LAYER" | "BROILER" })
                  }
                >
                  <SelectTrigger id="edit-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LAYER">Layer</SelectItem>
                    <SelectItem value="BROILER">Broiler</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-breed">Breed *</Label>
                <Input
                  id="edit-breed"
                  value={editBatch.breed}
                  onChange={(e) => setEditBatch({ ...editBatch, breed: e.target.value })}
                  placeholder="e.g., ISA Brown"
                />
              </div>

              <div>
                <Label htmlFor="edit-arrivalDate">Arrival Date *</Label>
                <Input
                  id="edit-arrivalDate"
                  type="date"
                  value={editBatch.arrivalDate}
                  onChange={(e) => setEditBatch({ ...editBatch, arrivalDate: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="edit-initialCount">Initial Count *</Label>
                <Input
                  id="edit-initialCount"
                  type="number"
                  value={editBatch.initialCount}
                  onChange={(e) => setEditBatch({ ...editBatch, initialCount: e.target.value })}
                  placeholder="e.g., 1000"
                />
              </div>

              <div>
                <Label htmlFor="edit-currentCount">Current Count *</Label>
                <Input
                  id="edit-currentCount"
                  type="number"
                  value={editBatch.currentCount}
                  onChange={(e) => setEditBatch({ ...editBatch, currentCount: e.target.value })}
                  placeholder="e.g., 980"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Mortality: {parseInt(editBatch.initialCount || "0") - parseInt(editBatch.currentCount || "0")} birds
                  {editBatch.initialCount && editBatch.currentCount && (
                    <span> ({(((parseInt(editBatch.initialCount) - parseInt(editBatch.currentCount)) / parseInt(editBatch.initialCount)) * 100).toFixed(1)}%)</span>
                  )}
                </p>
              </div>

              <div>
                <Label htmlFor="edit-supplier">Supplier *</Label>
                <Input
                  id="edit-supplier"
                  value={editBatch.supplier}
                  onChange={(e) => setEditBatch({ ...editBatch, supplier: e.target.value })}
                  placeholder="e.g., Zartech Farms"
                />
              </div>

              <div>
                <Label htmlFor="edit-costPerBird">Cost per Bird (₦) *</Label>
                <Input
                  id="edit-costPerBird"
                  type="number"
                  step="0.01"
                  value={editBatch.costPerBird}
                  onChange={(e) => setEditBatch({ ...editBatch, costPerBird: e.target.value })}
                  placeholder="e.g., 450"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-notes">Notes (Optional)</Label>
              <Textarea
                id="edit-notes"
                value={editBatch.notes}
                onChange={(e) => setEditBatch({ ...editBatch, notes: e.target.value })}
                placeholder="Additional notes about this batch..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleUpdateBatch}
                disabled={
                  !editBatch.breed ||
                  !editBatch.initialCount ||
                  !editBatch.currentCount ||
                  !editBatch.supplier ||
                  !editBatch.costPerBird
                }
              >
                Update Batch
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
