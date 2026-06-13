"use client";

import { useState } from "react";
import { mockBatches, formatCurrency } from "@/lib/mockData";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Syringe,
  Plus,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  Filter,
  Edit,
  Trash2,
} from "lucide-react";
import { format, addDays, differenceInDays, parseISO } from "date-fns";

// Common poultry vaccines
const COMMON_VACCINES = [
  { value: "newcastle", label: "Newcastle Disease (NCD)" },
  { value: "gumboro", label: "Infectious Bursal Disease (Gumboro)" },
  { value: "fowlpox", label: "Fowl Pox" },
  { value: "ib", label: "Infectious Bronchitis (IB)" },
  { value: "mareks", label: "Marek's Disease" },
  { value: "avian-influenza", label: "Avian Influenza" },
  { value: "fowl-cholera", label: "Fowl Cholera" },
  { value: "coccidiosis", label: "Coccidiosis" },
  { value: "other", label: "Other" },
];

type VaccinationStatus = "UPCOMING" | "OVERDUE" | "COMPLETED";

interface Vaccination {
  id: string;
  batchId: string;
  batchCode: string;
  vaccineName: string;
  scheduledDate: string;
  administeredDate?: string;
  dose: string;
  cost: number;
  notes: string;
  administeredBy?: string;
  status: VaccinationStatus;
}

export default function VaccinationsPage() {
  const today = new Date();
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([
    {
      id: "v1",
      batchId: "batch1",
      batchCode: "L-2026-001",
      vaccineName: "Newcastle Disease (NCD)",
      scheduledDate: format(addDays(today, 2), "yyyy-MM-dd"),
      dose: "1 drop per bird",
      cost: 45000,
      notes: "First dose - intranasal administration",
      status: "UPCOMING",
    },
    {
      id: "v2",
      batchId: "batch2",
      batchCode: "B-2026-001",
      vaccineName: "Infectious Bursal Disease (Gumboro)",
      scheduledDate: format(addDays(today, 5), "yyyy-MM-dd"),
      dose: "1 drop per bird",
      cost: 38000,
      notes: "Second dose - drinking water method",
      status: "UPCOMING",
    },
    {
      id: "v3",
      batchId: "batch1",
      batchCode: "L-2026-001",
      vaccineName: "Fowl Pox",
      scheduledDate: format(addDays(today, -3), "yyyy-MM-dd"),
      dose: "Wing web puncture",
      cost: 42000,
      notes: "Single dose at 6 weeks",
      status: "OVERDUE",
    },
    {
      id: "v4",
      batchId: "batch1",
      batchCode: "L-2026-001",
      vaccineName: "Marek's Disease",
      scheduledDate: format(addDays(today, -30), "yyyy-MM-dd"),
      administeredDate: format(addDays(today, -30), "yyyy-MM-dd"),
      dose: "Subcutaneous - 0.2ml per chick",
      cost: 55000,
      notes: "Day-old vaccination at hatchery",
      administeredBy: "Dr. Ibrahim (Vet)",
      status: "COMPLETED",
    },
    {
      id: "v5",
      batchId: "batch2",
      batchCode: "B-2026-001",
      vaccineName: "Newcastle Disease (NCD)",
      scheduledDate: format(addDays(today, -15), "yyyy-MM-dd"),
      administeredDate: format(addDays(today, -15), "yyyy-MM-dd"),
      dose: "1 drop per bird",
      cost: 40000,
      notes: "First dose completed successfully",
      administeredBy: "Muhammad Ilu",
      status: "COMPLETED",
    },
  ]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVaccination, setEditingVaccination] = useState<Vaccination | null>(null);
  const [filterStatus, setFilterStatus] = useState<VaccinationStatus | "ALL">("ALL");
  const [filterBatch, setFilterBatch] = useState<string>("ALL");

  // Form state
  const [formData, setFormData] = useState({
    batchId: "",
    vaccineName: "",
    scheduledDate: format(new Date(), "yyyy-MM-dd"),
    dose: "",
    cost: "",
    notes: "",
  });

  // Calculate stats
  const upcomingVaccinations = vaccinations.filter((v) => {
    const daysUntil = differenceInDays(parseISO(v.scheduledDate), today);
    return v.status === "UPCOMING" && daysUntil <= 7 && daysUntil >= 0;
  }).length;

  const overdueVaccinations = vaccinations.filter((v) => v.status === "OVERDUE").length;

  const completedThisMonth = vaccinations.filter((v) => {
    if (!v.administeredDate) return false;
    const adminDate = parseISO(v.administeredDate);
    return (
      v.status === "COMPLETED" &&
      adminDate.getMonth() === today.getMonth() &&
      adminDate.getFullYear() === today.getFullYear()
    );
  }).length;

  const totalAdministered = vaccinations.filter((v) => v.status === "COMPLETED").length;

  // Get status badge variant
  const getStatusBadge = (vaccination: Vaccination) => {
    const daysUntil = differenceInDays(parseISO(vaccination.scheduledDate), today);

    if (vaccination.status === "COMPLETED") {
      return <Badge variant="default">Completed</Badge>;
    } else if (vaccination.status === "OVERDUE") {
      return <Badge variant="destructive">Overdue</Badge>;
    } else if (daysUntil <= 3) {
      return <Badge variant="secondary">Due Soon</Badge>;
    } else {
      return <Badge variant="outline">Upcoming</Badge>;
    }
  };

  // Filter vaccinations
  const filteredVaccinations = vaccinations.filter((v) => {
    const statusMatch = filterStatus === "ALL" || v.status === filterStatus;
    const batchMatch = filterBatch === "ALL" || v.batchId === filterBatch;
    return statusMatch && batchMatch;
  });

  // Separate upcoming and history
  const upcomingList = filteredVaccinations
    .filter((v) => v.status === "UPCOMING" || v.status === "OVERDUE")
    .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());

  const historyList = filteredVaccinations
    .filter((v) => v.status === "COMPLETED")
    .sort((a, b) => {
      if (!a.administeredDate || !b.administeredDate) return 0;
      return parseISO(b.administeredDate).getTime() - parseISO(a.administeredDate).getTime();
    });

  // Handle form submission
  const handleSubmit = () => {
    if (!formData.batchId || !formData.vaccineName || !formData.scheduledDate) {
      alert("Please fill in all required fields");
      return;
    }

    const batch = mockBatches.find((b) => b.id === formData.batchId);
    if (!batch) return;

    const daysUntil = differenceInDays(parseISO(formData.scheduledDate), today);
    let status: VaccinationStatus = "UPCOMING";
    if (daysUntil < 0) {
      status = "OVERDUE";
    }

    const newVaccination: Vaccination = {
      id: `v${Date.now()}`,
      batchId: formData.batchId,
      batchCode: batch.batchCode,
      vaccineName: formData.vaccineName,
      scheduledDate: formData.scheduledDate,
      dose: formData.dose,
      cost: parseFloat(formData.cost) || 0,
      notes: formData.notes,
      status,
    };

    if (editingVaccination) {
      setVaccinations(
        vaccinations.map((v) => (v.id === editingVaccination.id ? { ...newVaccination, id: v.id } : v))
      );
    } else {
      setVaccinations([...vaccinations, newVaccination]);
    }

    handleCloseDialog();
  };

  // Handle mark as completed
  const handleMarkCompleted = (vaccinationId: string) => {
    const administeredBy = prompt("Enter administrator name:");
    if (!administeredBy) return;

    setVaccinations(
      vaccinations.map((v) =>
        v.id === vaccinationId
          ? {
              ...v,
              status: "COMPLETED" as VaccinationStatus,
              administeredDate: format(new Date(), "yyyy-MM-dd"),
              administeredBy,
            }
          : v
      )
    );
  };

  // Handle edit
  const handleEdit = (vaccination: Vaccination) => {
    setEditingVaccination(vaccination);
    setFormData({
      batchId: vaccination.batchId,
      vaccineName: vaccination.vaccineName,
      scheduledDate: vaccination.scheduledDate,
      dose: vaccination.dose,
      cost: vaccination.cost.toString(),
      notes: vaccination.notes,
    });
    setIsDialogOpen(true);
  };

  // Handle delete
  const handleDelete = (vaccinationId: string) => {
    if (confirm("Are you sure you want to delete this vaccination record?")) {
      setVaccinations(vaccinations.filter((v) => v.id !== vaccinationId));
    }
  };

  // Handle close dialog
  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingVaccination(null);
    setFormData({
      batchId: "",
      vaccineName: "",
      scheduledDate: format(new Date(), "yyyy-MM-dd"),
      dose: "",
      cost: "",
      notes: "",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Vaccination Schedule & Tracking</h1>
            <p className="text-muted-foreground mt-1">
              Manage vaccination schedules and track administration history
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <Button className="gap-2" onClick={() => {
              setEditingVaccination(null);
              setIsDialogOpen(true);
            }}>
              <Plus className="h-4 w-4" />
              Schedule Vaccination
            </Button>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingVaccination ? "Edit Vaccination" : "Schedule New Vaccination"}
                </DialogTitle>
                <DialogDescription>
                  {editingVaccination
                    ? "Update vaccination details"
                    : "Add a new vaccination to the schedule"}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="batch">Batch</Label>
                    <Select
                      value={formData.batchId}
                      onValueChange={(value) => setFormData({ ...formData, batchId: value || "" })}
                    >
                      <SelectTrigger id="batch">
                        <SelectValue placeholder="Select batch" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockBatches.map((batch) => (
                          <SelectItem key={batch.id} value={batch.id}>
                            {batch.batchCode} - {batch.type} ({batch.currentCount} birds)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="vaccine">Vaccine Name</Label>
                    <Select
                      value={formData.vaccineName}
                      onValueChange={(value) => setFormData({ ...formData, vaccineName: value || "" })}
                    >
                      <SelectTrigger id="vaccine">
                        <SelectValue placeholder="Select vaccine" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_VACCINES.map((vaccine) => (
                          <SelectItem key={vaccine.value} value={vaccine.label}>
                            {vaccine.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scheduled-date">Scheduled Date</Label>
                    <Input
                      id="scheduled-date"
                      type="date"
                      value={formData.scheduledDate}
                      onChange={(e) =>
                        setFormData({ ...formData, scheduledDate: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cost">Cost (₦)</Label>
                    <Input
                      id="cost"
                      type="number"
                      min="0"
                      step="100"
                      placeholder="0"
                      value={formData.cost}
                      onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dose">Dose / Administration Method</Label>
                  <Input
                    id="dose"
                    placeholder="e.g., 1 drop per bird, 0.2ml subcutaneous"
                    value={formData.dose}
                    onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Additional notes, instructions, or observations..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={handleCloseDialog}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editingVaccination ? "Update" : "Schedule"} Vaccination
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
                  Upcoming (7 days)
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{upcomingVaccinations}</div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>Next 7 days</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Overdue
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold text-red-600">{overdueVaccinations}</div>
              <div className="flex items-center gap-1 text-xs text-red-600">
                <AlertCircle className="h-3 w-3" />
                <span>Requires attention</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Completed This Month
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{completedThisMonth}</div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingUp className="h-3 w-3" />
                <span>{format(today, "MMMM yyyy")}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Administered
                </CardTitle>
                <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <Syringe className="h-4 w-4 text-purple-700" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-2xl font-bold">{totalAdministered}</div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Syringe className="h-3 w-3" />
                <span>All time</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Filters:</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 flex-1">
                <div className="space-y-1 flex-1">
                  <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
                    Status
                  </Label>
                  <Select
                    value={filterStatus}
                    onValueChange={(value) => setFilterStatus(value as VaccinationStatus | "ALL")}
                  >
                    <SelectTrigger id="filter-status" size="sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Status</SelectItem>
                      <SelectItem value="UPCOMING">Upcoming</SelectItem>
                      <SelectItem value="OVERDUE">Overdue</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 flex-1">
                  <Label htmlFor="filter-batch" className="text-xs text-muted-foreground">
                    Batch
                  </Label>
                  <Select value={filterBatch} onValueChange={(v) => v !== null && setFilterBatch(v)}>
                    <SelectTrigger id="filter-batch" size="sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Batches</SelectItem>
                      {mockBatches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.batchCode}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(filterStatus !== "ALL" || filterBatch !== "ALL") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilterStatus("ALL");
                    setFilterBatch("ALL");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Vaccinations */}
        {upcomingList.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-700" />
                </div>
                <div>
                  <CardTitle className="text-lg">Upcoming Vaccinations</CardTitle>
                  <CardDescription className="text-sm">
                    Scheduled vaccinations and overdue items
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch</TableHead>
                      <TableHead>Vaccine</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-center">Days Until</TableHead>
                      <TableHead>Dose</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcomingList.map((vaccination) => {
                      const daysUntil = differenceInDays(parseISO(vaccination.scheduledDate), today);
                      return (
                        <TableRow key={vaccination.id}>
                          <TableCell className="font-medium">{vaccination.batchCode}</TableCell>
                          <TableCell>{vaccination.vaccineName}</TableCell>
                          <TableCell>{format(parseISO(vaccination.scheduledDate), "MMM dd, yyyy")}</TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`font-medium ${
                                daysUntil < 0
                                  ? "text-red-600"
                                  : daysUntil <= 3
                                  ? "text-orange-600"
                                  : "text-blue-600"
                              }`}
                            >
                              {daysUntil < 0 ? `${Math.abs(daysUntil)} days ago` : `${daysUntil} days`}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate text-xs">
                            {vaccination.dose || "-"}
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(vaccination.cost)}</TableCell>
                          <TableCell className="text-center">{getStatusBadge(vaccination)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleMarkCompleted(vaccination.id)}
                              >
                                <CheckCircle className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(vaccination)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(vaccination.id)}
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
        )}

        {/* Vaccination History */}
        {historyList.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-700" />
                </div>
                <div>
                  <CardTitle className="text-lg">Vaccination History</CardTitle>
                  <CardDescription className="text-sm">
                    Completed vaccination records
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date Administered</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Vaccine</TableHead>
                      <TableHead>Administered By</TableHead>
                      <TableHead>Dose</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyList.map((vaccination) => (
                      <TableRow key={vaccination.id}>
                        <TableCell className="font-medium">
                          {vaccination.administeredDate
                            ? format(parseISO(vaccination.administeredDate), "MMM dd, yyyy")
                            : "-"}
                        </TableCell>
                        <TableCell>{vaccination.batchCode}</TableCell>
                        <TableCell>{vaccination.vaccineName}</TableCell>
                        <TableCell>{vaccination.administeredBy || "-"}</TableCell>
                        <TableCell className="max-w-[150px] truncate text-xs">
                          {vaccination.dose || "-"}
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(vaccination.cost)}</TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs">
                          {vaccination.notes || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => handleEdit(vaccination)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(vaccination.id)}
                            >
                              <Trash2 className="h-3 w-3 text-red-600" />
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

        {/* Empty State */}
        {filteredVaccinations.length === 0 && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                <Syringe className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">No vaccinations found</p>
                <p className="text-sm mt-1">
                  {filterStatus !== "ALL" || filterBatch !== "ALL"
                    ? "Try adjusting your filters"
                    : "Schedule your first vaccination to get started"}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Help Card */}
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-1">Vaccination Best Practices:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  <li>Schedule vaccinations at least 7 days in advance for planning</li>
                  <li>Newcastle Disease (NCD) requires multiple doses - follow the schedule strictly</li>
                  <li>Gumboro vaccination is critical between 10-14 days of age</li>
                  <li>Always record the batch number and expiry date of vaccines used</li>
                  <li>Monitor birds for 24-48 hours after vaccination for adverse reactions</li>
                  <li>Marek's Disease vaccine must be given on day 1 for effectiveness</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
