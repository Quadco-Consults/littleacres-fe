"use client";

import { MapPin } from "lucide-react";
import type { Livestock } from "@/lib/data/types";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { DetailList, SectionCard } from "./parts";
import {
  ACQUISITION_LABELS,
  GENDER_LABELS,
  STATUS_LABELS,
  STATUS_TONE,
  TYPE_LABELS,
  calculateAge,
} from "./utils";

export function OverviewTab({ animal }: { animal: Livestock }) {
  const age = calculateAge(animal.dateOfBirth);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SectionCard title="Identification">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {animal.image && (
            // eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL
            <img
              src={animal.image}
              alt={`Photo of ${animal.name || animal.tagNumber}`}
              className="size-28 shrink-0 rounded-lg border object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <DetailList
              items={[
                { label: "Tag number", value: animal.tagNumber },
                { label: "Name", value: animal.name || "—" },
                { label: "Type", value: `${TYPE_LABELS[animal.type]} · ${GENDER_LABELS[animal.gender]}` },
                { label: "Breed", value: animal.breed },
                { label: "Date of birth", value: formatDate(animal.dateOfBirth) },
                { label: "Age", value: `${age.years} yr ${age.months} mo` },
                {
                  label: "Status",
                  value: <Badge variant={STATUS_TONE[animal.status]}>{STATUS_LABELS[animal.status]}</Badge>,
                },
              ]}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Location and acquisition">
        <DetailList
          items={[
            {
              label: "Location",
              value: (
                <span className="inline-flex items-start gap-1">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  {animal.location}
                </span>
              ),
            },
            { label: "Acquired", value: ACQUISITION_LABELS[animal.acquisitionMethod] },
            { label: "Acquisition date", value: formatDate(animal.acquisitionDate) },
            { label: "Cost", value: animal.acquisitionCost ? formatCurrency(animal.acquisitionCost) : "—" },
            { label: "Current weight", value: animal.currentWeight ? `${formatNumber(animal.currentWeight, 1)} kg` : "—" },
          ]}
        />
      </SectionCard>
    </div>
  );
}
