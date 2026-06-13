"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Plus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
// TODO: Backend Integration - Uncomment when backend is ready
// import { createStockReconciliation } from "@/app/actions/stockReconciliation";
const createStockReconciliation: any = null; // Temporary placeholder
import { useRouter } from "next/navigation";

interface StockReconciliation {
  id: string;
  countDate: Date;
  physicalCount: number;
  systemCount: number;
  variance: number;
  notes: string | null;
  conductedBy: { name: string };
}

interface StockReconciliationProps {
  batchId: string;
  currentSystemStock: number;
  reconciliations: StockReconciliation[];
}

export function StockReconciliation({
  batchId,
  currentSystemStock,
  reconciliations,
}: StockReconciliationProps) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [countDate, setCountDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [physicalCount, setPhysicalCount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const variance = physicalCount - currentSystemStock;
  const variancePercent = currentSystemStock > 0
    ? ((variance / currentSystemStock) * 100).toFixed(2)
    : "0.00";

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      await createStockReconciliation({
        batchId,
        countDate: new Date(countDate),
        physicalCount,
        notes,
      });

      setIsDialogOpen(false);
      setPhysicalCount(0);
      setNotes("");
      setCountDate(new Date().toISOString().split("T")[0]);
      router.refresh();
    } catch (error) {
      console.error("Error creating stock reconciliation:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to create stock reconciliation"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getVarianceBadge = (variance: number, systemCount: number) => {
    const percent = Math.abs((variance / systemCount) * 100);
    if (percent < 2) {
      return <Badge variant="default">Normal</Badge>;
    } else if (percent < 5) {
      return <Badge variant="outline" className="border-amber-500 text-amber-600">Moderate</Badge>;
    } else {
      return <Badge variant="destructive">High</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Current System Stock: <span className="font-semibold">{currentSystemStock}</span>
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" />
            Conduct Stock Count
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Conduct Stock Reconciliation</DialogTitle>
              <DialogDescription>
                Perform a physical count and compare with system records
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="countDate">Count Date</Label>
                <Input
                  id="countDate"
                  type="date"
                  value={countDate}
                  onChange={(e) => setCountDate(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="rounded-lg bg-muted p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">System Stock:</span>
                  <span className="text-lg font-bold">{currentSystemStock}</span>
                </div>
              </div>

              <div>
                <Label htmlFor="physicalCount">Physical Count</Label>
                <Input
                  id="physicalCount"
                  type="number"
                  min="0"
                  value={physicalCount || ""}
                  onChange={(e) => setPhysicalCount(parseInt(e.target.value) || 0)}
                  placeholder="Enter actual count"
                  className="mt-1"
                />
              </div>

              {physicalCount > 0 && (
                <div className="rounded-lg border p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Variance:</span>
                      <span
                        className={`text-lg font-bold ${
                          variance > 0
                            ? "text-green-600"
                            : variance < 0
                            ? "text-destructive"
                            : ""
                        }`}
                      >
                        {variance > 0 ? "+" : ""}
                        {variance} ({variance > 0 ? "+" : ""}{variancePercent}%)
                      </span>
                    </div>
                    {Math.abs(variance) > 0 && (
                      <div className="flex items-start gap-2 rounded-md bg-amber-50 p-2 text-sm text-amber-800 dark:bg-amber-950/20 dark:text-amber-400">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>
                          {variance > 0
                            ? "Physical count exceeds system records. This could indicate unrecorded birds or data entry errors."
                            : "Physical count is less than system records. This could indicate unrecorded mortality or losses."}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any observations or explanations..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={isLoading || physicalCount === 0}>
                  {isLoading ? "Saving..." : "Save Count"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {reconciliations.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          No stock reconciliations yet. Conduct your first physical count.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>System Count</TableHead>
                <TableHead>Physical Count</TableHead>
                <TableHead>Variance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Conducted By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reconciliations.map((rec) => (
                <TableRow key={rec.id}>
                  <TableCell>
                    {format(new Date(rec.countDate), "dd-MMM-yyyy")}
                  </TableCell>
                  <TableCell>{rec.systemCount.toLocaleString()}</TableCell>
                  <TableCell>{rec.physicalCount.toLocaleString()}</TableCell>
                  <TableCell>
                    <span
                      className={`font-semibold ${
                        rec.variance > 0
                          ? "text-green-600"
                          : rec.variance < 0
                          ? "text-destructive"
                          : ""
                      }`}
                    >
                      {rec.variance > 0 ? "+" : ""}
                      {rec.variance} (
                      {rec.variance > 0 ? "+" : ""}
                      {((rec.variance / rec.systemCount) * 100).toFixed(2)}%)
                    </span>
                  </TableCell>
                  <TableCell>
                    {getVarianceBadge(rec.variance, rec.systemCount)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {rec.conductedBy.name}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {reconciliations.length > 0 && reconciliations[0].notes && (
        <div className="rounded-lg border bg-muted/50 p-4">
          <p className="text-sm font-medium">Latest Count Notes:</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {reconciliations[0].notes}
          </p>
        </div>
      )}
    </div>
  );
}
