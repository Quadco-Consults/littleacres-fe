"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Baby, CalendarDays, Milk, Pencil, Rabbit, Scale, Trash2, Wallet } from "lucide-react";
import { useDB, useHydrated } from "@/lib/store";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnimalFormDialog } from "@/components/livestock/AnimalFormDialog";
import { BreedingTab } from "@/components/livestock/BreedingTab";
import { FamilyTab } from "@/components/livestock/FamilyTab";
import { GrowthTab } from "@/components/livestock/GrowthTab";
import { HealthTab } from "@/components/livestock/HealthTab";
import { MilkRecordDialog, MilkTab } from "@/components/livestock/MilkTab";
import { OverviewTab } from "@/components/livestock/OverviewTab";
import { useDeleteAnimal } from "@/components/livestock/useDeleteAnimal";
import {
  ACQUISITION_LABELS,
  GENDER_LABELS,
  STATUS_LABELS,
  STATUS_TONE,
  byDateDesc,
  calculateAge,
  calvesCount,
  displayName,
  isDairyCow,
  milkTotal,
} from "@/components/livestock/utils";

export default function LivestockProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const hydrated = useHydrated();
  const livestock = useDB((db) => db.livestock);
  const milkRecords = useDB((db) => db.milkRecords);
  const calvingRecords = useDB((db) => db.calvingRecords);
  const weightRecords = useDB((db) => db.weightRecords);
  const deleteAnimal = useDeleteAnimal();

  const [editOpen, setEditOpen] = useState(false);
  const [milkOpen, setMilkOpen] = useState(false);

  const animal = livestock.find((a) => a.id === id);
  const lastWeighed = useMemo(
    () => weightRecords.filter((r) => r.livestockId === id).sort(byDateDesc((r) => r.date))[0],
    [weightRecords, id]
  );

  // The store is only readable in the browser; avoid flashing "not found" for animals added locally.
  if (!hydrated) return null;

  if (!animal) {
    return (
      <Page>
        <EmptyState
          icon={Rabbit}
          title="Animal not found"
          description="It may have been deleted, or the link is wrong."
          action={
            <Button render={<Link href="/livestock" />} nativeButton={false}>
              Back to livestock
            </Button>
          }
        />
      </Page>
    );
  }

  const dairy = isDairyCow(animal);
  const age = calculateAge(animal.dateOfBirth);
  const milk7 = dairy ? milkTotal(milkRecords, animal.id, 7) : 0;

  const onDelete = async () => {
    if (await deleteAnimal(animal)) router.push("/livestock");
  };

  return (
    <Page>
      <PageHeader
        back={{ href: "/livestock", label: "Livestock" }}
        title={displayName(animal)}
        meta={<Badge variant={STATUS_TONE[animal.status]}>{STATUS_LABELS[animal.status]}</Badge>}
        description={`${animal.breed} ${GENDER_LABELS[animal.gender].toLowerCase()} · Tag ${animal.tagNumber}`}
        actions={
          <>
            {dairy && animal.status === "ACTIVE" && (
              <Button onClick={() => setMilkOpen(true)}>
                <Milk /> Log milk
              </Button>
            )}
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil /> Edit
            </Button>
            <Button variant="outline" onClick={() => void onDelete()} aria-label={`Delete ${displayName(animal)}`}>
              <Trash2 /> Delete
            </Button>
          </>
        }
      />

      <KpiGrid>
        <KpiCard label="Age" value={`${age.years}y ${age.months}m`} icon={CalendarDays} tone="neutral" hint={`Born ${formatDate(animal.dateOfBirth)}`} />
        <KpiCard
          label="Current weight"
          value={animal.currentWeight ? `${formatNumber(animal.currentWeight, 1)} kg` : "—"}
          icon={Scale}
          hint={lastWeighed ? `Weighed ${formatDate(lastWeighed.date)}` : "Not weighed yet"}
        />
        {dairy ? (
          <>
            <KpiCard
              label="Milk (7 days)"
              value={`${formatNumber(milk7, 1)} L`}
              icon={Milk}
              tone="info"
              hint={`Avg ${formatNumber(milk7 / 7, 1)} L/day`}
            />
            <KpiCard label="Calves" value={formatNumber(calvesCount(calvingRecords, animal.id))} icon={Baby} tone="harvest" hint="Lifetime" />
          </>
        ) : (
          <>
            <KpiCard
              label="Acquired"
              value={ACQUISITION_LABELS[animal.acquisitionMethod]}
              icon={CalendarDays}
              tone="info"
              hint={formatDate(animal.acquisitionDate)}
            />
            <KpiCard
              label="Value"
              value={animal.acquisitionCost ? formatCurrency(animal.acquisitionCost) : "—"}
              icon={Wallet}
              tone="harvest"
              hint="Acquisition cost"
            />
          </>
        )}
      </KpiGrid>

      <Tabs key={animal.id} defaultValue="overview" className="gap-4">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <TabsList className="w-max group-data-horizontal/tabs:h-11 md:group-data-horizontal/tabs:h-9">
            <TabsTrigger value="overview" className="px-3">Overview</TabsTrigger>
            {dairy && (
              <>
                <TabsTrigger value="milk" className="px-3">Milk</TabsTrigger>
                <TabsTrigger value="breeding" className="px-3">Breeding</TabsTrigger>
              </>
            )}
            <TabsTrigger value="health" className="px-3">Health</TabsTrigger>
            <TabsTrigger value="growth" className="px-3">Growth</TabsTrigger>
            <TabsTrigger value="family" className="px-3">Family</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview">
          <OverviewTab animal={animal} />
        </TabsContent>
        {dairy && (
          <>
            <TabsContent value="milk">
              <MilkTab animal={animal} />
            </TabsContent>
            <TabsContent value="breeding">
              <BreedingTab animal={animal} />
            </TabsContent>
          </>
        )}
        <TabsContent value="health">
          <HealthTab animal={animal} />
        </TabsContent>
        <TabsContent value="growth">
          <GrowthTab animal={animal} />
        </TabsContent>
        <TabsContent value="family">
          <FamilyTab animal={animal} />
        </TabsContent>
      </Tabs>

      <AnimalFormDialog open={editOpen} onOpenChange={setEditOpen} animal={animal} />
      {dairy && <MilkRecordDialog open={milkOpen} onOpenChange={setMilkOpen} animal={animal} />}
    </Page>
  );
}
