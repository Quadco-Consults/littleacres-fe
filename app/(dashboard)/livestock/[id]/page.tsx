"use client";

import { useState } from "react";
import { use } from "react";
import Link from "next/link";
import {
  mockLivestock,
  mockMilkRecords,
  mockCalvingRecords,
  mockHealthRecords,
  mockWeightRecords,
  calculateAge,
  getTotalMilkProduction,
  getTotalCalves,
  getOffspring,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  ArrowLeft,
  Calendar,
  Milk,
  Baby,
  HeartPulse,
  TrendingUp,
  MapPin,
  DollarSign,
  Edit,
  Plus,
  Users,
} from "lucide-react";
import { format } from "date-fns";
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

export default function LivestockProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [livestock, setLivestock] = useState(mockLivestock);
  const [milkRecordsList, setMilkRecordsList] = useState(mockMilkRecords);
  const [calvingRecordsList, setCalvingRecordsList] = useState(mockCalvingRecords);
  const [healthRecordsList, setHealthRecordsList] = useState(mockHealthRecords);
  const [weightRecordsList, setWeightRecordsList] = useState(mockWeightRecords);

  const animal = livestock.find((a) => a.id === id);

  // Dialog states
  const [showMilkDialog, setShowMilkDialog] = useState(false);
  const [showCalvingDialog, setShowCalvingDialog] = useState(false);
  const [showHealthDialog, setShowHealthDialog] = useState(false);
  const [showWeightDialog, setShowWeightDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);

  // Milk form
  const [milkMorning, setMilkMorning] = useState(0);
  const [milkEvening, setMilkEvening] = useState(0);
  const [milkQuality, setMilkQuality] = useState<"EXCELLENT" | "GOOD" | "FAIR" | "POOR">("GOOD");
  const [milkNotes, setMilkNotes] = useState("");

  // Calving form
  const [calvingDate, setCalvingDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [breedingDate, setBreedingDate] = useState("");
  const [bullId, setBullId] = useState("");
  const [calfGender, setCalfGender] = useState<"MALE" | "FEMALE">("FEMALE");
  const [calfWeight, setCalfWeight] = useState("");
  const [calvingDifficulty, setCalvingDifficulty] = useState<"EASY" | "ASSISTED" | "DIFFICULT" | "CESAREAN">("EASY");
  const [calvingHealth, setCalvingHealth] = useState<"HEALTHY" | "COMPLICATIONS" | "DECEASED">("HEALTHY");
  const [calvingNotes, setCalvingNotes] = useState("");

  // Health form
  const [healthDate, setHealthDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [healthType, setHealthType] = useState<"VACCINATION" | "DEWORMING" | "TREATMENT" | "VET_VISIT" | "CHECKUP">("VACCINATION");
  const [healthDescription, setHealthDescription] = useState("");
  const [healthMedication, setHealthMedication] = useState("");
  const [healthDosage, setHealthDosage] = useState("");
  const [healthVeterinarian, setHealthVeterinarian] = useState("");
  const [healthCost, setHealthCost] = useState("");
  const [healthNextDue, setHealthNextDue] = useState("");
  const [healthNotes, setHealthNotes] = useState("");

  // Weight form
  const [weightDate, setWeightDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [weight, setWeight] = useState("");
  const [bodyCondition, setBodyCondition] = useState("");
  const [weightNotes, setWeightNotes] = useState("");

  // Status form
  const [newStatus, setNewStatus] = useState<Livestock["status"]>("ACTIVE");

  if (!animal) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
        <div className="p-4 lg:p-8 max-w-[1600px] mx-auto">
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">Animal not found</p>
              <Link href="/livestock">
                <Button className="mt-4">Back to Livestock</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Handler functions
  const handleLogMilk = () => {
    const newRecord = {
      id: `milk-${String(milkRecordsList.length + 1).padStart(3, "0")}`,
      livestockId: animal.id,
      date: new Date(),
      morningYield: milkMorning,
      eveningYield: milkEvening,
      totalYield: milkMorning + milkEvening,
      quality: milkQuality,
      notes: milkNotes || undefined,
    };

    setMilkRecordsList([newRecord, ...milkRecordsList]);
    setShowMilkDialog(false);
    setMilkMorning(0);
    setMilkEvening(0);
    setMilkQuality("GOOD");
    setMilkNotes("");
  };

  const handleRecordCalving = () => {
    const newRecord = {
      id: `calv-${String(calvingRecordsList.length + 1).padStart(3, "0")}`,
      motherId: animal.id,
      calvingDate: new Date(calvingDate),
      breedingDate: breedingDate ? new Date(breedingDate) : undefined,
      bullId: bullId || undefined,
      bullName: bullId ? livestock.find(a => a.id === bullId)?.name : undefined,
      calfGender: calfGender,
      calfWeight: calfWeight ? parseFloat(calfWeight) : undefined,
      calvingDifficulty,
      healthStatus: calvingHealth,
      notes: calvingNotes || undefined,
    };

    setCalvingRecordsList([newRecord, ...calvingRecordsList]);
    setShowCalvingDialog(false);
    setCalvingDate(format(new Date(), "yyyy-MM-dd"));
    setBreedingDate("");
    setBullId("");
    setCalfWeight("");
    setCalvingNotes("");
  };

  const handleAddHealthRecord = () => {
    const newRecord = {
      id: `health-${String(healthRecordsList.length + 1).padStart(3, "0")}`,
      livestockId: animal.id,
      date: new Date(healthDate),
      type: healthType,
      description: healthDescription,
      medication: healthMedication || undefined,
      dosage: healthDosage || undefined,
      veterinarian: healthVeterinarian || undefined,
      cost: healthCost ? parseFloat(healthCost) : undefined,
      nextDueDate: healthNextDue ? new Date(healthNextDue) : undefined,
      notes: healthNotes || undefined,
    };

    setHealthRecordsList([newRecord, ...healthRecordsList]);
    setShowHealthDialog(false);
    setHealthDate(format(new Date(), "yyyy-MM-dd"));
    setHealthDescription("");
    setHealthMedication("");
    setHealthDosage("");
    setHealthVeterinarian("");
    setHealthCost("");
    setHealthNextDue("");
    setHealthNotes("");
  };

  const handleAddWeightRecord = () => {
    const newRecord = {
      id: `weight-${String(weightRecordsList.length + 1).padStart(3, "0")}`,
      livestockId: animal.id,
      date: new Date(weightDate),
      weight: parseFloat(weight),
      bodyConditionScore: bodyCondition ? parseFloat(bodyCondition) : undefined,
      notes: weightNotes || undefined,
    };

    setWeightRecordsList([newRecord, ...weightRecordsList]);

    // Update animal's current weight
    setLivestock(livestock.map(a =>
      a.id === animal.id ? { ...a, currentWeight: parseFloat(weight) } : a
    ));

    setShowWeightDialog(false);
    setWeightDate(format(new Date(), "yyyy-MM-dd"));
    setWeight("");
    setBodyCondition("");
    setWeightNotes("");
  };

  const handleUpdateStatus = () => {
    setLivestock(livestock.map(a =>
      a.id === animal.id ? { ...a, status: newStatus } : a
    ));
    setShowStatusDialog(false);
  };

  const age = calculateAge(animal.dateOfBirth);
  const ageString = `${age.years} years, ${age.months} months`;
  const milkRecords = milkRecordsList.filter((r) => r.livestockId === animal.id);
  const calvingRecords = calvingRecordsList.filter((r) => r.motherId === animal.id);
  const healthRecords = healthRecordsList.filter((r) => r.livestockId === animal.id);
  const weightRecords = weightRecordsList.filter((r) => r.livestockId === animal.id);
  const offspring = getOffspring(animal.id);
  const mother = animal.motherId ? livestock.find((a) => a.id === animal.motherId) : null;
  const father = animal.fatherId ? livestock.find((a) => a.id === animal.fatherId) : null;

  // Calculate milk stats
  const totalMilk7Days = getTotalMilkProduction(animal.id, 7);
  const totalMilk30Days = getTotalMilkProduction(animal.id, 30);
  const avgDailyMilk = milkRecords.length > 0 ? totalMilk7Days / 7 : 0;

  // Prepare chart data
  const milkChartData = milkRecords.slice(0, 14).reverse().map((record) => ({
    date: format(record.date, "MMM dd"),
    milk: record.totalYield,
  }));

  const weightChartData = weightRecords.slice().reverse().map((record) => ({
    date: format(record.date, "MMM dd"),
    weight: record.weight,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/livestock">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {animal.name || animal.tagNumber}
              </h1>
              <p className="text-muted-foreground mt-1">
                {animal.breed} {animal.gender} • Tag: {animal.tagNumber}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {animal.type === "CATTLE" && animal.gender === "COW" && (
              <Button onClick={() => setShowMilkDialog(true)} className="gap-2">
                <Milk className="h-4 w-4" />
                Log Milk
              </Button>
            )}
            <Button variant="outline" className="gap-2" onClick={() => {
              setNewStatus(animal.status);
              setShowStatusDialog(true);
            }}>
              <Edit className="h-4 w-4" />
              Change Status
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Age
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{age.years}y {age.months}m</div>
              <p className="text-xs text-muted-foreground">
                Born {format(animal.dateOfBirth, "MMM dd, yyyy")}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Current Weight
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {animal.currentWeight ? `${animal.currentWeight}kg` : "N/A"}
              </div>
              <p className="text-xs text-muted-foreground">
                {weightRecords.length > 0 && `Last weighed ${format(weightRecords[0].date, "MMM dd")}`}
              </p>
            </CardContent>
          </Card>

          {animal.type === "CATTLE" && animal.gender === "COW" && (
            <>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Milk (7 days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold flex items-center gap-2">
                    <Milk className="h-5 w-5 text-blue-600" />
                    {totalMilk7Days.toFixed(1)}L
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg {avgDailyMilk.toFixed(1)}L/day
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Calves
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold flex items-center gap-2">
                    <Baby className="h-5 w-5 text-pink-600" />
                    {getTotalCalves(animal.id)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Lifetime production
                  </p>
                </CardContent>
              </Card>
            </>
          )}

          {(!animal.type || animal.type !== "CATTLE" || animal.gender !== "COW") && (
            <>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Acquisition
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm font-medium">
                    {animal.acquisitionMethod.replace(/_/g, " ")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(animal.acquisitionDate, "MMM dd, yyyy")}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Value
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xl font-bold">
                    {animal.acquisitionCost ? formatCurrency(animal.acquisitionCost) : "N/A"}
                  </div>
                  <p className="text-xs text-muted-foreground">Acquisition cost</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            {animal.type === "CATTLE" && animal.gender === "COW" && (
              <>
                <TabsTrigger value="milk">Milk Production</TabsTrigger>
                <TabsTrigger value="breeding">Breeding & Calving</TabsTrigger>
              </>
            )}
            <TabsTrigger value="health">Health Records</TabsTrigger>
            <TabsTrigger value="growth">Growth & Weight</TabsTrigger>
            <TabsTrigger value="family">Family Tree</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Tag Number:</div>
                    <div className="font-medium">{animal.tagNumber}</div>

                    <div className="text-muted-foreground">Name:</div>
                    <div className="font-medium">{animal.name || "N/A"}</div>

                    <div className="text-muted-foreground">Type:</div>
                    <div><Badge variant="outline">{animal.type}</Badge></div>

                    <div className="text-muted-foreground">Breed:</div>
                    <div className="font-medium">{animal.breed}</div>

                    <div className="text-muted-foreground">Gender:</div>
                    <div><Badge variant="secondary">{animal.gender}</Badge></div>

                    <div className="text-muted-foreground">Date of Birth:</div>
                    <div className="font-medium">{format(animal.dateOfBirth, "MMM dd, yyyy")}</div>

                    <div className="text-muted-foreground">Age:</div>
                    <div className="font-medium">{ageString}</div>

                    <div className="text-muted-foreground">Status:</div>
                    <div>
                      <Badge variant={animal.status === "ACTIVE" ? "default" : "secondary"}>
                        {animal.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Location & Acquisition</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Location:</div>
                    <div className="font-medium flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {animal.location}
                    </div>

                    <div className="text-muted-foreground">Acquisition:</div>
                    <div className="font-medium">{animal.acquisitionMethod.replace(/_/g, " ")}</div>

                    <div className="text-muted-foreground">Acquisition Date:</div>
                    <div className="font-medium">
                      {format(animal.acquisitionDate, "MMM dd, yyyy")}
                    </div>

                    {animal.acquisitionCost && (
                      <>
                        <div className="text-muted-foreground">Purchase Cost:</div>
                        <div className="font-medium">{formatCurrency(animal.acquisitionCost)}</div>
                      </>
                    )}

                    {animal.currentWeight && (
                      <>
                        <div className="text-muted-foreground">Current Weight:</div>
                        <div className="font-medium">{animal.currentWeight}kg</div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Milk Production Tab */}
          {animal.type === "CATTLE" && animal.gender === "COW" && (
            <TabsContent value="milk" className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Last 7 Days</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{totalMilk7Days.toFixed(1)}L</div>
                    <p className="text-xs text-muted-foreground">Avg {avgDailyMilk.toFixed(1)}L/day</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Last 30 Days</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{totalMilk30Days.toFixed(1)}L</div>
                    <p className="text-xs text-muted-foreground">
                      Avg {(totalMilk30Days / 30).toFixed(1)}L/day
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Records</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{milkRecords.length}</div>
                    <p className="text-xs text-muted-foreground">Daily entries</p>
                  </CardContent>
                </Card>
              </div>

              {/* Milk Chart */}
              {milkChartData.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Daily Milk Production (Last 14 Days)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={milkChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis label={{ value: "Liters", angle: -90, position: "insideLeft" }} />
                        <Tooltip />
                        <Bar dataKey="milk" fill="#2563eb" name="Milk (L)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* Milk Records Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Milk Records</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Morning (L)</TableHead>
                        <TableHead className="text-right">Evening (L)</TableHead>
                        <TableHead className="text-right">Total (L)</TableHead>
                        <TableHead>Quality</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {milkRecords.slice(0, 10).map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>{format(record.date, "MMM dd, yyyy")}</TableCell>
                          <TableCell className="text-right">{record.morningYield.toFixed(1)}</TableCell>
                          <TableCell className="text-right">{record.eveningYield.toFixed(1)}</TableCell>
                          <TableCell className="text-right font-medium">
                            {record.totalYield.toFixed(1)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                record.quality === "EXCELLENT" || record.quality === "GOOD"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {record.quality}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Breeding & Calving Tab */}
          {animal.type === "CATTLE" && animal.gender === "COW" && (
            <TabsContent value="breeding" className="space-y-4">
              <div className="flex justify-end mb-4">
                <Button onClick={() => setShowCalvingDialog(true)} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Record Calving
                </Button>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Total Calves</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{getTotalCalves(animal.id)}</div>
                    <p className="text-xs text-muted-foreground">Lifetime production</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Last Calving</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {calvingRecords.length > 0 ? (
                      <>
                        <div className="text-lg font-medium">
                          {format(calvingRecords[0].calvingDate, "MMM dd, yyyy")}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {calvingRecords[0].calfGender} calf
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">No records</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Offspring</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{offspring.length}</div>
                    <p className="text-xs text-muted-foreground">On farm</p>
                  </CardContent>
                </Card>
              </div>

              {/* Calving Records */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Calving History</CardTitle>
                    <Button size="sm" className="gap-2">
                      <Plus className="h-4 w-4" />
                      Add Record
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {calvingRecords.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No calving records</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Calving Date</TableHead>
                          <TableHead>Bull</TableHead>
                          <TableHead>Calf</TableHead>
                          <TableHead>Weight</TableHead>
                          <TableHead>Difficulty</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {calvingRecords.map((record) => (
                          <TableRow key={record.id}>
                            <TableCell>{format(record.calvingDate, "MMM dd, yyyy")}</TableCell>
                            <TableCell>{record.bullName || "N/A"}</TableCell>
                            <TableCell>
                              {record.calfGender && (
                                <Badge variant="outline">{record.calfGender}</Badge>
                              )}
                            </TableCell>
                            <TableCell>{record.calfWeight ? `${record.calfWeight}kg` : "N/A"}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  record.calvingDifficulty === "EASY" ? "default" : "secondary"
                                }
                              >
                                {record.calvingDifficulty}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  record.healthStatus === "HEALTHY" ? "default" : "secondary"
                                }
                              >
                                {record.healthStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-xs truncate text-sm">
                              {record.notes || "-"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Health Records Tab */}
          <TabsContent value="health" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Health History</CardTitle>
                  <Button size="sm" className="gap-2" onClick={() => setShowHealthDialog(true)}>
                    <Plus className="h-4 w-4" />
                    Add Record
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {healthRecords.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No health records</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Medication</TableHead>
                        <TableHead>Veterinarian</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead>Next Due</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {healthRecords.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>{format(record.date, "MMM dd, yyyy")}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{record.type}</Badge>
                          </TableCell>
                          <TableCell>{record.description}</TableCell>
                          <TableCell className="text-sm">{record.medication || "-"}</TableCell>
                          <TableCell className="text-sm">{record.veterinarian || "-"}</TableCell>
                          <TableCell className="text-right">
                            {record.cost ? formatCurrency(record.cost) : "-"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {record.nextDueDate ? format(record.nextDueDate, "MMM dd, yyyy") : "-"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Growth & Weight Tab */}
          <TabsContent value="growth" className="space-y-4">
            {weightChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Weight Growth Chart</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={weightChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis label={{ value: "Weight (kg)", angle: -90, position: "insideLeft" }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="#16a34a"
                        strokeWidth={2}
                        name="Weight (kg)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Weight Records</CardTitle>
                  <Button size="sm" className="gap-2" onClick={() => setShowWeightDialog(true)}>
                    <Plus className="h-4 w-4" />
                    Add Weight
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {weightRecords.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No weight records</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Weight (kg)</TableHead>
                        <TableHead className="text-right">Body Condition</TableHead>
                        <TableHead className="text-right">Change</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {weightRecords.map((record, index) => {
                        const prevRecord = weightRecords[index + 1];
                        const change = prevRecord ? record.weight - prevRecord.weight : 0;

                        return (
                          <TableRow key={record.id}>
                            <TableCell>{format(record.date, "MMM dd, yyyy")}</TableCell>
                            <TableCell className="text-right font-medium">
                              {record.weight}kg
                            </TableCell>
                            <TableCell className="text-right">
                              {record.bodyConditionScore ? `${record.bodyConditionScore}/5` : "-"}
                            </TableCell>
                            <TableCell className="text-right">
                              {prevRecord && (
                                <span className={change >= 0 ? "text-green-600" : "text-red-600"}>
                                  {change >= 0 ? "+" : ""}
                                  {change.toFixed(1)}kg
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-sm">{record.notes || "-"}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Family Tree Tab */}
          <TabsContent value="family" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {/* Parents */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Parents
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mother && (
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="text-sm text-muted-foreground">Mother</p>
                        <p className="font-medium">{mother.name || mother.tagNumber}</p>
                        <p className="text-xs text-muted-foreground">{mother.breed}</p>
                      </div>
                      <Link href={`/livestock/${mother.id}`}>
                        <Button size="sm" variant="outline">View</Button>
                      </Link>
                    </div>
                  )}
                  {father && (
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="text-sm text-muted-foreground">Father</p>
                        <p className="font-medium">{father.name || father.tagNumber}</p>
                        <p className="text-xs text-muted-foreground">{father.breed}</p>
                      </div>
                      <Link href={`/livestock/${father.id}`}>
                        <Button size="sm" variant="outline">View</Button>
                      </Link>
                    </div>
                  )}
                  {!mother && !father && (
                    <p className="text-center text-muted-foreground py-8">No parent records</p>
                  )}
                </CardContent>
              </Card>

              {/* Offspring */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Baby className="h-5 w-5" />
                    Offspring ({offspring.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {offspring.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No offspring on farm</p>
                  ) : (
                    <div className="space-y-3">
                      {offspring.map((child) => (
                        <div
                          key={child.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div>
                            <p className="font-medium">{child.name || child.tagNumber}</p>
                            <p className="text-xs text-muted-foreground">
                              {child.gender} • {child.breed}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Born {format(child.dateOfBirth, "MMM dd, yyyy")}
                            </p>
                          </div>
                          <Link href={`/livestock/${child.id}`}>
                            <Button size="sm" variant="outline">View</Button>
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Milk Logging Dialog */}
        <Dialog open={showMilkDialog} onOpenChange={setShowMilkDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Milk className="h-5 w-5 text-blue-600" />
                Log Milk Production
              </DialogTitle>
              <DialogDescription>
                Record today's milk yield for {animal.name || animal.tagNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="morning">Morning Yield (Liters)</Label>
                  <Input
                    id="morning"
                    type="number"
                    step="0.1"
                    min="0"
                    value={milkMorning || ""}
                    onChange={(e) => setMilkMorning(parseFloat(e.target.value) || 0)}
                    placeholder="0.0"
                  />
                </div>

                <div>
                  <Label htmlFor="evening">Evening Yield (Liters)</Label>
                  <Input
                    id="evening"
                    type="number"
                    step="0.1"
                    min="0"
                    value={milkEvening || ""}
                    onChange={(e) => setMilkEvening(parseFloat(e.target.value) || 0)}
                    placeholder="0.0"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="milkQuality">Quality</Label>
                <Select value={milkQuality} onValueChange={(v) => v && setMilkQuality(v as typeof milkQuality)}>
                  <SelectTrigger id="milkQuality">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EXCELLENT">Excellent</SelectItem>
                    <SelectItem value="GOOD">Good</SelectItem>
                    <SelectItem value="FAIR">Fair</SelectItem>
                    <SelectItem value="POOR">Poor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="milkNotes">Notes (Optional)</Label>
                <Textarea
                  id="milkNotes"
                  value={milkNotes}
                  onChange={(e) => setMilkNotes(e.target.value)}
                  placeholder="Any observations about milk production..."
                  rows={2}
                />
              </div>

              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total Yield:</span>
                  <span className="text-2xl font-bold text-blue-700">
                    {(milkMorning + milkEvening).toFixed(1)}L
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowMilkDialog(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleLogMilk}
                  disabled={milkMorning + milkEvening <= 0}
                >
                  Save Record
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Calving Record Dialog */}
        {animal.type === "CATTLE" && animal.gender === "COW" && (
          <Dialog open={showCalvingDialog} onOpenChange={setShowCalvingDialog}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Baby className="h-5 w-5 text-pink-600" />
                  Record Calving Event
                </DialogTitle>
                <DialogDescription>
                  Record a calving event for {animal.name || animal.tagNumber}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="calvingDate">Calving Date *</Label>
                    <Input
                      id="calvingDate"
                      type="date"
                      value={calvingDate}
                      onChange={(e) => setCalvingDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="breedingDate">Breeding Date</Label>
                    <Input
                      id="breedingDate"
                      type="date"
                      value={breedingDate}
                      onChange={(e) => setBreedingDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="bullId">Bull</Label>
                    <Select value={bullId} onValueChange={(v) => v !== null && setBullId(v)}>
                      <SelectTrigger id="bullId">
                        <SelectValue placeholder="Select bull" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {livestock.filter(a => a.type === "CATTLE" && a.gender === "BULL").map(a => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.tagNumber} - {a.name || "Unnamed"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="calfGender">Calf Gender *</Label>
                    <Select value={calfGender} onValueChange={(v) => v && setCalfGender(v as typeof calfGender)}>
                      <SelectTrigger id="calfGender">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MALE">Male</SelectItem>
                        <SelectItem value="FEMALE">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="calfWeight">Calf Weight (kg)</Label>
                    <Input
                      id="calfWeight"
                      type="number"
                      step="0.1"
                      value={calfWeight}
                      onChange={(e) => setCalfWeight(e.target.value)}
                      placeholder="e.g., 32"
                    />
                  </div>

                  <div>
                    <Label htmlFor="calvingDifficulty">Calving Difficulty *</Label>
                    <Select value={calvingDifficulty} onValueChange={(v) => v && setCalvingDifficulty(v as typeof calvingDifficulty)}>
                      <SelectTrigger id="calvingDifficulty">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EASY">Easy</SelectItem>
                        <SelectItem value="ASSISTED">Assisted</SelectItem>
                        <SelectItem value="DIFFICULT">Difficult</SelectItem>
                        <SelectItem value="CESAREAN">Cesarean</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="calvingHealth">Health Status *</Label>
                    <Select value={calvingHealth} onValueChange={(v) => v && setCalvingHealth(v as typeof calvingHealth)}>
                      <SelectTrigger id="calvingHealth">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HEALTHY">Healthy</SelectItem>
                        <SelectItem value="COMPLICATIONS">Complications</SelectItem>
                        <SelectItem value="DECEASED">Deceased</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="calvingNotes">Notes</Label>
                  <Textarea
                    id="calvingNotes"
                    value={calvingNotes}
                    onChange={(e) => setCalvingNotes(e.target.value)}
                    placeholder="Any observations about the calving..."
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCalvingDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleRecordCalving}>
                    Save Record
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Health Record Dialog */}
        <Dialog open={showHealthDialog} onOpenChange={setShowHealthDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-red-600" />
                Add Health Record
              </DialogTitle>
              <DialogDescription>
                Record a health event for {animal.name || animal.tagNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="healthDate">Date *</Label>
                  <Input
                    id="healthDate"
                    type="date"
                    value={healthDate}
                    onChange={(e) => setHealthDate(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="healthType">Type *</Label>
                  <Select value={healthType} onValueChange={(v) => v && setHealthType(v as typeof healthType)}>
                    <SelectTrigger id="healthType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VACCINATION">Vaccination</SelectItem>
                      <SelectItem value="DEWORMING">Deworming</SelectItem>
                      <SelectItem value="TREATMENT">Treatment</SelectItem>
                      <SelectItem value="VET_VISIT">Vet Visit</SelectItem>
                      <SelectItem value="CHECKUP">Checkup</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2">
                  <Label htmlFor="healthDescription">Description *</Label>
                  <Input
                    id="healthDescription"
                    value={healthDescription}
                    onChange={(e) => setHealthDescription(e.target.value)}
                    placeholder="e.g., FMD Vaccination"
                  />
                </div>

                <div>
                  <Label htmlFor="healthMedication">Medication</Label>
                  <Input
                    id="healthMedication"
                    value={healthMedication}
                    onChange={(e) => setHealthMedication(e.target.value)}
                    placeholder="e.g., Ivermectin"
                  />
                </div>

                <div>
                  <Label htmlFor="healthDosage">Dosage</Label>
                  <Input
                    id="healthDosage"
                    value={healthDosage}
                    onChange={(e) => setHealthDosage(e.target.value)}
                    placeholder="e.g., 10ml oral"
                  />
                </div>

                <div>
                  <Label htmlFor="healthVeterinarian">Veterinarian</Label>
                  <Input
                    id="healthVeterinarian"
                    value={healthVeterinarian}
                    onChange={(e) => setHealthVeterinarian(e.target.value)}
                    placeholder="e.g., Dr. Adeyemi"
                  />
                </div>

                <div>
                  <Label htmlFor="healthCost">Cost (₦)</Label>
                  <Input
                    id="healthCost"
                    type="number"
                    value={healthCost}
                    onChange={(e) => setHealthCost(e.target.value)}
                    placeholder="e.g., 3500"
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="healthNextDue">Next Due Date</Label>
                  <Input
                    id="healthNextDue"
                    type="date"
                    value={healthNextDue}
                    onChange={(e) => setHealthNextDue(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="healthNotes">Notes</Label>
                <Textarea
                  id="healthNotes"
                  value={healthNotes}
                  onChange={(e) => setHealthNotes(e.target.value)}
                  placeholder="Any observations..."
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowHealthDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddHealthRecord} disabled={!healthDescription}>
                  Save Record
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Weight Record Dialog */}
        <Dialog open={showWeightDialog} onOpenChange={setShowWeightDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Record Weight
              </DialogTitle>
              <DialogDescription>
                Record weight measurement for {animal.name || animal.tagNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="weightDate">Date *</Label>
                <Input
                  id="weightDate"
                  type="date"
                  value={weightDate}
                  onChange={(e) => setWeightDate(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="weight">Weight (kg) *</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g., 520"
                />
              </div>

              <div>
                <Label htmlFor="bodyCondition">Body Condition Score (1-5)</Label>
                <Input
                  id="bodyCondition"
                  type="number"
                  step="0.5"
                  min="1"
                  max="5"
                  value={bodyCondition}
                  onChange={(e) => setBodyCondition(e.target.value)}
                  placeholder="e.g., 4"
                />
              </div>

              <div>
                <Label htmlFor="weightNotes">Notes</Label>
                <Textarea
                  id="weightNotes"
                  value={weightNotes}
                  onChange={(e) => setWeightNotes(e.target.value)}
                  placeholder="Any observations..."
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowWeightDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddWeightRecord} disabled={!weight}>
                  Save Record
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Status Change Dialog */}
        <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change Animal Status</DialogTitle>
              <DialogDescription>
                Update the status of {animal.name || animal.tagNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="newStatus">New Status *</Label>
                <Select value={newStatus} onValueChange={(v) => v && setNewStatus(v as typeof newStatus)}>
                  <SelectTrigger id="newStatus">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="SOLD">Sold</SelectItem>
                    <SelectItem value="DECEASED">Deceased</SelectItem>
                    <SelectItem value="TRANSFERRED">Transferred</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowStatusDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateStatus}>
                  Update Status
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
