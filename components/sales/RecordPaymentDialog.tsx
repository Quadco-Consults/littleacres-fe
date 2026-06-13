"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
// TODO: Backend Integration - Uncomment when backend is ready
// import { createPaymentSchema, type CreatePaymentInput } from "@/lib/validators/sales";
// import { createPayment } from "@/app/actions/sales";
type CreatePaymentInput = any; // Temporary placeholder
const createPaymentSchema: any = {}; // Temporary placeholder
const createPayment = async (data: any) => ({ success: true }); // Temporary placeholder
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
import { DollarSign } from "lucide-react";
import { format } from "date-fns";

interface RecordPaymentDialogProps {
  sale: {
    id: string;
    saleNumber: string;
    total: any;
    amountDue: any;
  };
}

export function RecordPaymentDialog({ sale }: RecordPaymentDialogProps) {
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
  } = useForm<CreatePaymentInput>({
    resolver: zodResolver(createPaymentSchema),
    defaultValues: {
      saleId: sale.id,
      paymentDate: new Date(),
      amount: Number(sale.amountDue),
      paymentMethod: "CASH",
    },
  });

  const onSubmit = async (data: CreatePaymentInput) => {
    try {
      setIsSubmitting(true);
      const result = await createPayment(data);
      if (result.success) {
        setOpen(false);
        reset();
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to record payment:", error);
      alert(error instanceof Error ? error.message : "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="w-full gap-2" size="lg" />
        }
      >
        <DollarSign className="h-5 w-5" />
        Record Payment
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>
            Record a payment for sale {sale.saleNumber}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="bg-muted/50 p-4 rounded-lg">
            <div className="flex justify-between mb-2">
              <span className="text-sm text-muted-foreground">Total Amount:</span>
              <span className="font-semibold">{formatCurrency(Number(sale.total))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Outstanding:</span>
              <span className="font-bold text-destructive">
                {formatCurrency(Number(sale.amountDue))}
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="paymentDate">Payment Date *</Label>
            <Input
              id="paymentDate"
              type="date"
              {...register("paymentDate", { valueAsDate: true })}
              max={format(new Date(), "yyyy-MM-dd")}
            />
            {errors.paymentDate && (
              <p className="text-sm text-destructive mt-1">{String(errors.paymentDate.message)}</p>
            )}
          </div>

          <div>
            <Label htmlFor="amount">Amount (₦) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              {...register("amount", { valueAsNumber: true })}
            />
            {errors.amount && (
              <p className="text-sm text-destructive mt-1">{String(errors.amount.message)}</p>
            )}
          </div>

          <div>
            <Label htmlFor="paymentMethod">Payment Method *</Label>
            <Select
              value={watch("paymentMethod")}
              onValueChange={(value) => setValue("paymentMethod", value as any)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="CHECK">Check</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="reference">Reference / Check Number</Label>
            <Input
              id="reference"
              placeholder="Transaction reference"
              {...register("reference")}
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional payment notes"
              rows={2}
              {...register("notes")}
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
              {isSubmitting ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
