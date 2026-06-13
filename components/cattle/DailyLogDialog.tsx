"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
// TODO: Backend Integration - Uncomment when backend is ready
// import { createCattleDailyLogSchema, type CreateCattleDailyLogInput } from "@/lib/validators/cattle";
// import { createCattleDailyLog } from "@/app/actions/cattle";
type CreateCattleDailyLogInput = any; // Temporary placeholder
const createCattleDailyLogSchema: any = {}; // Temporary placeholder
const createCattleDailyLog = async (data: any) => ({ success: true }); // Temporary placeholder
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { format } from "date-fns";

interface DailyLogDialogProps {
  cattleId: string;
  fullWidth?: boolean;
}

export function DailyLogDialog({ cattleId, fullWidth }: DailyLogDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateCattleDailyLogInput>({
    resolver: zodResolver(createCattleDailyLogSchema),
    defaultValues: {
      cattleId,
      date: new Date(),
    },
  });

  const onSubmit = async (data: CreateCattleDailyLogInput) => {
    try {
      setIsSubmitting(true);
      const result = await createCattleDailyLog(data);
      if (result.success) {
        setOpen(false);
        reset();
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to record daily log:", error);
      alert(error instanceof Error ? error.message : "Failed to record daily log");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className={fullWidth ? "w-full gap-2" : "gap-2"} size="sm" />
        }
      >
        <Plus className="h-4 w-4" />
        Record Daily Log
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Daily Log</DialogTitle>
          <DialogDescription>
            Log daily observations, milk production, and health status
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="date">Date *</Label>
            <Input
              id="date"
              type="date"
              {...register("date", { valueAsDate: true })}
              max={format(new Date(), "yyyy-MM-dd")}
            />
            {errors.date && (
              <p className="text-sm text-destructive mt-1">{String(errors.date.message)}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="morningMilk">Morning Milk (L)</Label>
              <Input
                id="morningMilk"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("morningMilk", { valueAsNumber: true })}
              />
            </div>

            <div>
              <Label htmlFor="eveningMilk">Evening Milk (L)</Label>
              <Input
                id="eveningMilk"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("eveningMilk", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="milkLiters">Total Milk (L)</Label>
            <Input
              id="milkLiters"
              type="number"
              step="0.1"
              placeholder="0.0"
              {...register("milkLiters", { valueAsNumber: true })}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Leave blank to auto-calculate from morning + evening
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="feedKg">Feed (kg)</Label>
              <Input
                id="feedKg"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("feedKg", { valueAsNumber: true })}
              />
            </div>

            <div>
              <Label htmlFor="waterLiters">Water (L)</Label>
              <Input
                id="waterLiters"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("waterLiters", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("weight", { valueAsNumber: true })}
              />
            </div>

            <div>
              <Label htmlFor="temperature">Temperature (°C)</Label>
              <Input
                id="temperature"
                type="number"
                step="0.1"
                placeholder="0.0"
                {...register("temperature", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="healthStatus">Health Status</Label>
            <Select
              value={watch("healthStatus") || ""}
              onValueChange={(value) => setValue("healthStatus", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="HEALTHY">Healthy</SelectItem>
                <SelectItem value="SICK">Sick</SelectItem>
                <SelectItem value="RECOVERING">Recovering</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="observations">Observations</Label>
            <Textarea
              id="observations"
              placeholder="Any notes or observations for today"
              rows={3}
              {...register("observations")}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? "Recording..." : "Record Log"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
