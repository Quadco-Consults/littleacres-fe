"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Check, X, Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
// TODO: Backend Integration - Uncomment when backend is ready
// import {
//   administerVaccination,
//   skipVaccination,
//   createVaccinationSchedule,
// } from "@/app/actions/vaccination";
const administerVaccination: any = null; // Temporary placeholder
const skipVaccination: any = null; // Temporary placeholder
const createVaccinationSchedule: any = null; // Temporary placeholder
import { useRouter } from "next/navigation";

interface Vaccination {
  id: string;
  vaccineName: string;
  scheduledAge: number;
  scheduledDate: Date;
  status: string;
  administeredAt: Date | null;
  administeredBy: { name: string } | null;
  notes: string | null;
}

interface VaccinationListProps {
  batchId: string;
  vaccinations: Vaccination[];
}

export function VaccinationList({
  batchId,
  vaccinations,
}: VaccinationListProps) {
  const router = useRouter();
  const [isAdministerDialogOpen, setIsAdministerDialogOpen] = useState(false);
  const [selectedVaccination, setSelectedVaccination] =
    useState<Vaccination | null>(null);
  const [administeredDate, setAdministeredDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleAdminister = async () => {
    if (!selectedVaccination) return;

    setIsLoading(true);
    try {
      await administerVaccination({
        id: selectedVaccination.id,
        administeredAt: new Date(administeredDate),
        notes,
      });

      setIsAdministerDialogOpen(false);
      setSelectedVaccination(null);
      setNotes("");
      router.refresh();
    } catch (error) {
      console.error("Error administering vaccination:", error);
      alert("Failed to administer vaccination");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async (id: string) => {
    if (!confirm("Are you sure you want to skip this vaccination?")) return;

    setIsLoading(true);
    try {
      await skipVaccination(id);
      router.refresh();
    } catch (error) {
      console.error("Error skipping vaccination:", error);
      alert("Failed to skip vaccination");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSchedule = async () => {
    if (
      !confirm(
        "This will create a standard vaccination schedule for this batch. Continue?"
      )
    )
      return;

    setIsLoading(true);
    try {
      await createVaccinationSchedule(batchId);
      router.refresh();
    } catch (error) {
      console.error("Error creating schedule:", error);
      alert("Failed to create vaccination schedule");
    } finally {
      setIsLoading(false);
    }
  };

  if (vaccinations.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="mb-4 text-muted-foreground">
          No vaccination schedule created yet
        </p>
        <Button onClick={handleCreateSchedule} disabled={isLoading}>
          <Plus className="mr-2 h-4 w-4" />
          Create Standard Schedule
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {vaccinations.filter((v) => v.status === "ADMINISTERED").length} of{" "}
          {vaccinations.length} completed
        </p>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vaccine</TableHead>
              <TableHead>Scheduled</TableHead>
              <TableHead>Age (days)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Administered</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vaccinations.map((vax) => (
              <TableRow key={vax.id}>
                <TableCell className="font-medium">{vax.vaccineName}</TableCell>
                <TableCell>
                  {format(new Date(vax.scheduledDate), "dd-MMM-yyyy")}
                </TableCell>
                <TableCell>{vax.scheduledAge}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      vax.status === "ADMINISTERED"
                        ? "default"
                        : vax.status === "OVERDUE"
                        ? "destructive"
                        : vax.status === "SKIPPED"
                        ? "secondary"
                        : "outline"
                    }
                  >
                    {vax.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {vax.administeredAt ? (
                    <div>
                      <div className="text-sm">
                        {format(new Date(vax.administeredAt), "dd-MMM-yyyy")}
                      </div>
                      {vax.administeredBy && (
                        <div className="text-xs text-muted-foreground">
                          by {vax.administeredBy.name}
                        </div>
                      )}
                    </div>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell>
                  {vax.status === "PENDING" || vax.status === "OVERDUE" ? (
                    <div className="flex gap-2">
                      <Dialog
                        open={
                          isAdministerDialogOpen &&
                          selectedVaccination?.id === vax.id
                        }
                        onOpenChange={(open) => {
                          setIsAdministerDialogOpen(open);
                          if (open) {
                            setSelectedVaccination(vax);
                            setAdministeredDate(
                              new Date().toISOString().split("T")[0]
                            );
                            setNotes("");
                          } else {
                            setSelectedVaccination(null);
                          }
                        }}
                      >
                        <DialogTrigger render={<Button variant="outline" size="sm" />}>
                          <Check className="mr-1 h-3 w-3" />
                          Done
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Administer Vaccination</DialogTitle>
                            <DialogDescription>
                              Record that {vax.vaccineName} has been
                              administered
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="administeredDate">
                                Administration Date
                              </Label>
                              <Input
                                id="administeredDate"
                                type="date"
                                value={administeredDate}
                                onChange={(e) =>
                                  setAdministeredDate(e.target.value)
                                }
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label htmlFor="notes">Notes (optional)</Label>
                              <Textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Any observations..."
                                rows={3}
                                className="mt-1"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                onClick={() => setIsAdministerDialogOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                onClick={handleAdminister}
                                disabled={isLoading}
                              >
                                {isLoading ? "Saving..." : "Save"}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSkip(vax.id)}
                        disabled={isLoading}
                      >
                        <X className="mr-1 h-3 w-3" />
                        Skip
                      </Button>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {vax.notes}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
