// Multi-collection writes for livestock.

import { updateDB } from "@/lib/store";
import type { WeightRecord } from "@/lib/data/types";
import { latestWeight } from "./utils";

/** Remove an animal with its records; offspring keep living but lose the parent link. */
export function deleteAnimal(id: string) {
  updateDB((db) => ({
    ...db,
    livestock: db.livestock
      .filter((a) => a.id !== id)
      .map((a) =>
        a.motherId === id || a.fatherId === id
          ? {
              ...a,
              motherId: a.motherId === id ? undefined : a.motherId,
              fatherId: a.fatherId === id ? undefined : a.fatherId,
            }
          : a
      ),
    milkRecords: db.milkRecords.filter((r) => r.livestockId !== id),
    calvingRecords: db.calvingRecords.filter((r) => r.motherId !== id),
    healthRecords: db.healthRecords.filter((r) => r.livestockId !== id),
    weightRecords: db.weightRecords.filter((r) => r.livestockId !== id),
  }));
}

/**
 * Apply a change to the weight records and keep the animal's current weight in
 * step with its most recent weighing.
 */
export function changeWeights(livestockId: string, recipe: (records: WeightRecord[]) => WeightRecord[]) {
  updateDB((db) => {
    const weightRecords = recipe(db.weightRecords);
    const latest = latestWeight(weightRecords, livestockId);
    return {
      ...db,
      weightRecords,
      livestock:
        latest === undefined
          ? db.livestock
          : db.livestock.map((a) => (a.id === livestockId ? { ...a, currentWeight: latest } : a)),
    };
  });
}
