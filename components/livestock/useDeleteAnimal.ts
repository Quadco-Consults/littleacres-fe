"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import type { Livestock } from "@/lib/data/types";
import { deleteAnimal } from "./actions";
import { displayName } from "./utils";

/** Confirm, delete the animal and its records, toast. Resolves true when deleted. */
export function useDeleteAnimal() {
  const confirm = useConfirm();
  return useCallback(
    async (animal: Livestock) => {
      const ok = await confirm({
        title: `Delete ${displayName(animal)}?`,
        description:
          "This removes the animal and all its milk, calving, health and weight records. To keep history, change its status to Sold, Deceased or Transferred instead.",
        confirmLabel: "Delete",
        destructive: true,
      });
      if (!ok) return false;
      deleteAnimal(animal.id);
      toast.success(`${displayName(animal)} deleted`);
      return true;
    },
    [confirm]
  );
}
