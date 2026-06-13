"use client";

import { useState } from "react";
import Link from "next/link";
import {
  mockLivestock,
  calculateAge,
  getTotalMilkProduction,
  getTotalCalves,
  type Livestock,
} from "@/lib/mockLivestock";
import { formatCurrency } from "@/lib/mockData";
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
import {
  Rabbit,
  Plus,
  Search,
  Eye,
  Milk,
  Baby,
  TrendingUp,
  Beef,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";
import { ImageUpload } from "@/components/ui/image-upload";

export default function LivestockPage() {
  const [livestock, setLivestock] = useState<Livestock[]>(mockLivestock);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [filterGender, setFilterGender] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ACTIVE");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // New animal form state
  const [newAnimal, setNewAnimal] = useState({
    tagNumber: "",
    name: "",
    type: "CATTLE" as "CATTLE" | "GOAT" | "SHEEP",
    breed: "",
    gender: "COW" as Livestock["gender"],
    dateOfBirth: "",
    acquisitionMethod: "PURCHASED" as Livestock["acquisitionMethod"],
    acquisitionDate: "",
    acquisitionCost: "",
    currentWeight: "",
    location: "",
    motherId: "",
    fatherId: "",
    image: "" as string | null,
  });

  // Handler functions
  const handleCreateAnimal = () => {
    const animal: Livestock = {
      id: `liv-${String(livestock.length + 1).padStart(3, "0")}`,
      tagNumber: newAnimal.tagNumber,
      name: newAnimal.name || undefined,
      type: newAnimal.type,
      breed: newAnimal.breed,
      gender: newAnimal.gender,
      dateOfBirth: new Date(newAnimal.dateOfBirth),
      acquisitionMethod: newAnimal.acquisitionMethod,
      acquisitionDate: new Date(newAnimal.acquisitionDate),
      acquisitionCost: newAnimal.acquisitionCost ? parseFloat(newAnimal.acquisitionCost) : undefined,
      currentWeight: newAnimal.currentWeight ? parseFloat(newAnimal.currentWeight) : undefined,
      status: "ACTIVE",
      location: newAnimal.location,
      motherId: newAnimal.motherId || undefined,
      fatherId: newAnimal.fatherId || undefined,
    };

    setLivestock([...livestock, animal]);
    setCreateDialogOpen(false);

    // Reset form
    setNewAnimal({
      tagNumber: "",
      name: "",
      type: "CATTLE",
      breed: "",
      gender: "COW",
      dateOfBirth: "",
      acquisitionMethod: "PURCHASED",
      acquisitionDate: "",
      acquisitionCost: "",
      currentWeight: "",
      location: "",
      motherId: "",
      fatherId: "",
      image: "" as string | null,
    });
  };

  const handleOpenCreateDialog = () => {
    // Generate next tag number
    const typePrefix = "CATTLE";
    const year = new Date().getFullYear();
    const count = livestock.filter(a => a.type === "CATTLE").length + 1;
    const suggestedTag = `${typePrefix.substring(0, 3)}-${year}-${String(count).padStart(3, "0")}`;

    setNewAnimal({
      ...newAnimal,
      tagNumber: suggestedTag,
      acquisitionDate: format(new Date(), "yyyy-MM-dd"),
    });
    setCreateDialogOpen(true);
  };

  // Filter livestock
  const filteredLivestock = livestock.filter((animal) => {
    const matchesSearch =
      animal.tagNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.breed.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = filterType === "ALL" || animal.type === filterType;
    const matchesGender = filterGender === "ALL" || animal.gender === filterGender;
    const matchesStatus = filterStatus === "ALL" || animal.status === filterStatus;

    return matchesSearch && matchesType && matchesGender && matchesStatus;
  });

  // Calculate stats
  const totalAnimals = livestock.filter((a) => a.status === "ACTIVE").length;
  const totalCattle = livestock.filter((a) => a.type === "CATTLE" && a.status === "ACTIVE").length;
  const totalGoats = livestock.filter((a) => a.type === "GOAT" && a.status === "ACTIVE").length;
  const milkingCows = livestock.filter(
    (a) => a.type === "CATTLE" && a.gender === "COW" && a.status === "ACTIVE"
  ).length;
  const totalValue = livestock
    .filter((a) => a.status === "ACTIVE" && a.acquisitionCost)
    .reduce((sum, a) => sum + (a.acquisitionCost || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Livestock Registry</h1>
            <p className="text-muted-foreground mt-1">
              Individual animal tracking and management
            </p>
          </div>
          <Button className="gap-2" onClick={handleOpenCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Animal
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Animals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <Rabbit className="h-5 w-5 text-primary" />
                {totalAnimals}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Active livestock</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Cattle
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <Beef className="h-5 w-5 text-amber-600" />
                {totalCattle}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Cows, bulls, calves</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Goats & Sheep
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalGoats}</div>
              <p className="text-xs text-muted-foreground mt-1">Small ruminants</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Milking Cows
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <Milk className="h-5 w-5 text-blue-600" />
                {milkingCows}
              </div>
              <p className="text-xs text-muted-foreground mt-1">In production</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">
                {formatCurrency(totalValue)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Acquisition cost</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by tag, name, breed..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Select value={filterType} onValueChange={(v) => v !== null && setFilterType(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="CATTLE">Cattle</SelectItem>
                  <SelectItem value="GOAT">Goats</SelectItem>
                  <SelectItem value="SHEEP">Sheep</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterGender} onValueChange={(v) => v !== null && setFilterGender(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Genders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Genders</SelectItem>
                  <SelectItem value="COW">Cow</SelectItem>
                  <SelectItem value="BULL">Bull</SelectItem>
                  <SelectItem value="HEIFER">Heifer</SelectItem>
                  <SelectItem value="CALF">Calf</SelectItem>
                  <SelectItem value="STEER">Steer</SelectItem>
                  <SelectItem value="BUCK">Buck</SelectItem>
                  <SelectItem value="DOE">Doe</SelectItem>
                  <SelectItem value="RAM">Ram</SelectItem>
                  <SelectItem value="EWE">Ewe</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={(v) => v !== null && setFilterStatus(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="SOLD">Sold</SelectItem>
                  <SelectItem value="DECEASED">Deceased</SelectItem>
                  <SelectItem value="TRANSFERRED">Transferred</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Livestock Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Animals ({filteredLivestock.length})</CardTitle>
            <CardDescription>
              Complete registry of individual livestock
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tag Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Breed</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Weight</TableHead>
                    <TableHead>Acquisition</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Production</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLivestock.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-12 text-muted-foreground">
                        No animals found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLivestock.map((animal) => {
                      const age = calculateAge(animal.dateOfBirth);
                      const ageString =
                        age.years > 0
                          ? `${age.years}y ${age.months}m`
                          : `${age.months}m ${age.days}d`;

                      return (
                        <TableRow key={animal.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">{animal.tagNumber}</TableCell>
                          <TableCell>{animal.name || "-"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{animal.type}</Badge>
                          </TableCell>
                          <TableCell className="text-sm">{animal.breed}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {animal.gender}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{ageString}</TableCell>
                          <TableCell className="text-sm">
                            {animal.currentWeight ? `${animal.currentWeight}kg` : "-"}
                          </TableCell>
                          <TableCell className="text-sm">
                            <div>{animal.acquisitionMethod.replace(/_/g, " ")}</div>
                            <div className="text-xs text-muted-foreground">
                              {format(animal.acquisitionDate, "MMM yyyy")}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm max-w-[150px] truncate">
                            {animal.location}
                          </TableCell>
                          <TableCell>
                            {animal.type === "CATTLE" && animal.gender === "COW" && (
                              <div className="flex gap-2 text-xs">
                                <div className="flex items-center gap-1">
                                  <Milk className="h-3 w-3 text-blue-600" />
                                  <span>{getTotalMilkProduction(animal.id, 7).toFixed(1)}L</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Baby className="h-3 w-3 text-pink-600" />
                                  <span>{getTotalCalves(animal.id)}</span>
                                </div>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={animal.status === "ACTIVE" ? "default" : "secondary"}
                              className={
                                animal.status === "ACTIVE"
                                  ? "bg-green-100 text-green-700 hover:bg-green-100"
                                  : ""
                              }
                            >
                              {animal.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Link href={`/livestock/${animal.id}`}>
                              <Button size="sm" variant="ghost" className="gap-1">
                                <Eye className="h-3 w-3" />
                                View
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Create Animal Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Add New Animal
              </DialogTitle>
              <DialogDescription>
                Register a new animal in the livestock system
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Animal Photo */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold">Animal Photo</h3>
                <div className="flex justify-center">
                  <ImageUpload
                    value={newAnimal.image || undefined}
                    onChange={(value) => setNewAnimal({ ...newAnimal, image: value })}
                    variant="square"
                    label="Upload Photo"
                    description="Add a photo of the animal for easy identification"
                    maxSizeMB={5}
                  />
                </div>
              </div>

              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tagNumber">Tag Number *</Label>
                    <Input
                      id="tagNumber"
                      value={newAnimal.tagNumber}
                      onChange={(e) => setNewAnimal({ ...newAnimal, tagNumber: e.target.value })}
                      placeholder="e.g., COW-2026-001"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="name">Name (Optional)</Label>
                    <Input
                      id="name"
                      value={newAnimal.name}
                      onChange={(e) => setNewAnimal({ ...newAnimal, name: e.target.value })}
                      placeholder="e.g., Bella"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">Type *</Label>
                    <Select
                      value={newAnimal.type}
                      onValueChange={(value) =>
                        value && setNewAnimal({ ...newAnimal, type: value as "CATTLE" | "GOAT" | "SHEEP" })
                      }
                    >
                      <SelectTrigger id="type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CATTLE">Cattle</SelectItem>
                        <SelectItem value="GOAT">Goat</SelectItem>
                        <SelectItem value="SHEEP">Sheep</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="breed">Breed *</Label>
                    <Input
                      id="breed"
                      value={newAnimal.breed}
                      onChange={(e) => setNewAnimal({ ...newAnimal, breed: e.target.value })}
                      placeholder="e.g., Friesian"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender *</Label>
                    <Select
                      value={newAnimal.gender}
                      onValueChange={(value) =>
                        value && setNewAnimal({ ...newAnimal, gender: value as Livestock["gender"] })
                      }
                    >
                      <SelectTrigger id="gender">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {newAnimal.type === "CATTLE" && (
                          <>
                            <SelectItem value="COW">Cow</SelectItem>
                            <SelectItem value="BULL">Bull</SelectItem>
                            <SelectItem value="HEIFER">Heifer</SelectItem>
                            <SelectItem value="STEER">Steer</SelectItem>
                            <SelectItem value="CALF">Calf</SelectItem>
                          </>
                        )}
                        {newAnimal.type === "GOAT" && (
                          <>
                            <SelectItem value="BUCK">Buck</SelectItem>
                            <SelectItem value="DOE">Doe</SelectItem>
                          </>
                        )}
                        {newAnimal.type === "SHEEP" && (
                          <>
                            <SelectItem value="RAM">Ram</SelectItem>
                            <SelectItem value="EWE">Ewe</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={newAnimal.dateOfBirth}
                      onChange={(e) => setNewAnimal({ ...newAnimal, dateOfBirth: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Acquisition Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold">Acquisition Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="acquisitionMethod">Acquisition Method *</Label>
                    <Select
                      value={newAnimal.acquisitionMethod}
                      onValueChange={(value) =>
                        value && setNewAnimal({ ...newAnimal, acquisitionMethod: value as Livestock["acquisitionMethod"] })
                      }
                    >
                      <SelectTrigger id="acquisitionMethod">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PURCHASED">Purchased</SelectItem>
                        <SelectItem value="BORN_ON_FARM">Born on Farm</SelectItem>
                        <SelectItem value="DONATED">Donated</SelectItem>
                        <SelectItem value="INHERITED">Inherited</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="acquisitionDate">Acquisition Date *</Label>
                    <Input
                      id="acquisitionDate"
                      type="date"
                      value={newAnimal.acquisitionDate}
                      onChange={(e) => setNewAnimal({ ...newAnimal, acquisitionDate: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="acquisitionCost">Acquisition Cost (₦)</Label>
                    <Input
                      id="acquisitionCost"
                      type="number"
                      value={newAnimal.acquisitionCost}
                      onChange={(e) => setNewAnimal({ ...newAnimal, acquisitionCost: e.target.value })}
                      placeholder="e.g., 450000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currentWeight">Current Weight (kg)</Label>
                    <Input
                      id="currentWeight"
                      type="number"
                      value={newAnimal.currentWeight}
                      onChange={(e) => setNewAnimal({ ...newAnimal, currentWeight: e.target.value })}
                      placeholder="e.g., 520"
                    />
                  </div>
                </div>
              </div>

              {/* Location & Family */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold">Location & Family</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-2">
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      value={newAnimal.location}
                      onChange={(e) => setNewAnimal({ ...newAnimal, location: e.target.value })}
                      placeholder="e.g., Pen A - Dairy Section"
                    />
                  </div>

                  {newAnimal.acquisitionMethod === "BORN_ON_FARM" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="motherId">Mother ID (Optional)</Label>
                        <Select
                          value={newAnimal.motherId}
                          onValueChange={(value) => setNewAnimal({ ...newAnimal, motherId: value || "" })}
                        >
                          <SelectTrigger id="motherId">
                            <SelectValue placeholder="Select mother" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">None</SelectItem>
                            {livestock
                              .filter(a => a.type === newAnimal.type && ["COW", "DOE", "EWE"].includes(a.gender))
                              .map(a => (
                                <SelectItem key={a.id} value={a.id}>
                                  {a.tagNumber} - {a.name || "Unnamed"}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="fatherId">Father ID (Optional)</Label>
                        <Select
                          value={newAnimal.fatherId}
                          onValueChange={(value) => setNewAnimal({ ...newAnimal, fatherId: value || "" })}
                        >
                          <SelectTrigger id="fatherId">
                            <SelectValue placeholder="Select father" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">None</SelectItem>
                            {livestock
                              .filter(a => a.type === newAnimal.type && ["BULL", "BUCK", "RAM"].includes(a.gender))
                              .map(a => (
                                <SelectItem key={a.id} value={a.id}>
                                  {a.tagNumber} - {a.name || "Unnamed"}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  * Required fields
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateAnimal}
                    disabled={
                      !newAnimal.tagNumber ||
                      !newAnimal.breed ||
                      !newAnimal.dateOfBirth ||
                      !newAnimal.acquisitionDate ||
                      !newAnimal.location
                    }
                  >
                    Add Animal
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
