"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Baby, Beef, Milk, MoreVertical, Pencil, Plus, Rabbit, Search, Trash2, Wallet } from "lucide-react";
import { useCollection, useDB } from "@/lib/store";
import type { Livestock } from "@/lib/data/types";
import { formatCompactCurrency, formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { EmptyState, KpiCard, KpiGrid, Page, PageHeader } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AnimalFormDialog } from "@/components/livestock/AnimalFormDialog";
import { OptionSelect } from "@/components/livestock/OptionSelect";
import { useDeleteAnimal } from "@/components/livestock/useDeleteAnimal";
import {
  ACQUISITION_LABELS,
  GENDER_LABELS,
  STATUS_LABELS,
  STATUS_TONE,
  TYPE_LABELS,
  ageLabel,
  calvesCount,
  displayName,
  isDairyCow,
  milkTotal,
} from "@/components/livestock/utils";

const TYPE_FILTER = { ALL: "All types", ...TYPE_LABELS };
const GENDER_FILTER = { ALL: "All sexes", ...GENDER_LABELS };
const STATUS_FILTER = { ALL: "All statuses", ...STATUS_LABELS };

export default function LivestockPage() {
  const router = useRouter();
  const [livestock] = useCollection("livestock");
  const milkRecords = useDB((db) => db.milkRecords);
  const calvingRecords = useDB((db) => db.calvingRecords);
  const deleteAnimal = useDeleteAnimal();

  const [search, setSearch] = useState("");
  const [type, setType] = useState<keyof typeof TYPE_FILTER>("ALL");
  const [gender, setGender] = useState<keyof typeof GENDER_FILTER>("ALL");
  const [status, setStatus] = useState<keyof typeof STATUS_FILTER>("ACTIVE");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Livestock | undefined>();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return livestock
      .filter(
        (a) =>
          (!q ||
            a.tagNumber.toLowerCase().includes(q) ||
            a.name?.toLowerCase().includes(q) ||
            a.breed.toLowerCase().includes(q) ||
            a.location.toLowerCase().includes(q)) &&
          (type === "ALL" || a.type === type) &&
          (gender === "ALL" || a.gender === gender) &&
          (status === "ALL" || a.status === status)
      )
      .sort((a, b) => a.tagNumber.localeCompare(b.tagNumber));
  }, [livestock, search, type, gender, status]);

  const stats = useMemo(() => {
    const active = livestock.filter((a) => a.status === "ACTIVE");
    return {
      active: active.length,
      cattle: active.filter((a) => a.type === "CATTLE").length,
      smallRuminants: active.filter((a) => a.type !== "CATTLE").length,
      milkingCows: active.filter(isDairyCow).length,
      value: active.reduce((sum, a) => sum + (a.acquisitionCost ?? 0), 0),
    };
  }, [livestock]);

  const production = useMemo(() => {
    const map = new Map<string, { milk7: number; calves: number }>();
    livestock.filter(isDairyCow).forEach((a) =>
      map.set(a.id, { milk7: milkTotal(milkRecords, a.id, 7), calves: calvesCount(calvingRecords, a.id) })
    );
    return map;
  }, [livestock, milkRecords, calvingRecords]);

  const filtersActive = search !== "" || type !== "ALL" || gender !== "ALL" || status !== "ALL";
  const clearFilters = () => {
    setSearch("");
    setType("ALL");
    setGender("ALL");
    setStatus("ALL");
  };

  const openAdd = () => {
    setEditing(undefined);
    setFormOpen(true);
  };
  const openEdit = (animal: Livestock) => {
    setEditing(animal);
    setFormOpen(true);
  };

  const rowMenu = (animal: Livestock) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${displayName(animal)}`} />}
      >
        <MoreVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/livestock/${animal.id}`)}>View profile</DropdownMenuItem>
        <DropdownMenuItem onClick={() => openEdit(animal)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => void deleteAnimal(animal)}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const productionCell = (animal: Livestock) => {
    const p = production.get(animal.id);
    if (!p) return <span className="text-muted-foreground">—</span>;
    return (
      <span className="tabular inline-flex items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-1" title="Milk, last 7 days">
          <Milk className="size-3.5 text-info" aria-hidden />
          {formatNumber(p.milk7, 1)} L
        </span>
        <span className="inline-flex items-center gap-1" title="Calves recorded">
          <Baby className="size-3.5 text-harvest" aria-hidden />
          {p.calves} {p.calves === 1 ? "calf" : "calves"}
        </span>
      </span>
    );
  };

  return (
    <Page>
      <PageHeader
        title="Livestock registry"
        description="Individual cattle, goats and sheep: identity, production and health."
        actions={
          <Button onClick={openAdd}>
            <Plus /> Add animal
          </Button>
        }
      />

      <KpiGrid className="lg:grid-cols-5">
        <KpiCard label="Active animals" value={formatNumber(stats.active)} icon={Rabbit} />
        <KpiCard label="Cattle" value={formatNumber(stats.cattle)} icon={Beef} tone="harvest" hint="Cows, bulls, calves" />
        <KpiCard label="Goats and sheep" value={formatNumber(stats.smallRuminants)} icon={Rabbit} tone="neutral" />
        <KpiCard label="Milking cows" value={formatNumber(stats.milkingCows)} icon={Milk} tone="info" />
        <KpiCard
          label="Herd value"
          value={formatCompactCurrency(stats.value)}
          icon={Wallet}
          hint="At acquisition cost"
        />
      </KpiGrid>

      <Card className="gap-0 p-0">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              placeholder="Search tag, name, breed, location"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search livestock"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3 lg:flex">
            <OptionSelect value={type} onChange={setType} options={TYPE_FILTER} aria-label="Filter by type" className="lg:w-36" />
            <OptionSelect value={gender} onChange={setGender} options={GENDER_FILTER} aria-label="Filter by sex" className="lg:w-36" />
            <OptionSelect value={status} onChange={setStatus} options={STATUS_FILTER} aria-label="Filter by status" className="lg:w-40" />
          </div>
        </div>

        <p className="px-4 pt-3 text-sm text-muted-foreground" aria-live="polite">
          {filtered.length} of {livestock.length} animals
        </p>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Rabbit}
            title={livestock.length === 0 ? "No animals registered yet" : "No animals match these filters"}
            description={
              livestock.length === 0
                ? "Add your first cow, goat or sheep to start tracking it."
                : "Try a different search or clear the filters."
            }
            action={
              livestock.length === 0 || !filtersActive ? (
                <Button onClick={openAdd}>
                  <Plus /> Add animal
                </Button>
              ) : (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Phones: stacked cards */}
            <ul className="space-y-3 p-4 md:hidden">
              {filtered.map((animal) => (
                <li key={animal.id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/livestock/${animal.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{displayName(animal)}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {animal.tagNumber} · {animal.breed}
                      </p>
                    </Link>
                    <Badge variant={STATUS_TONE[animal.status]}>{STATUS_LABELS[animal.status]}</Badge>
                    {rowMenu(animal)}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Type</dt>
                      <dd>
                        {TYPE_LABELS[animal.type]} · {GENDER_LABELS[animal.gender]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Age / weight</dt>
                      <dd className="tabular">
                        {ageLabel(animal.dateOfBirth)} · {animal.currentWeight ? `${formatNumber(animal.currentWeight)} kg` : "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-xs text-muted-foreground">Location</dt>
                      <dd className="truncate">{animal.location}</dd>
                    </div>
                    {production.has(animal.id) && <div className="col-span-2">{productionCell(animal)}</div>}
                  </dl>
                  <Button variant="outline" className="mt-3 w-full" render={<Link href={`/livestock/${animal.id}`} />} nativeButton={false}>
                    View profile
                  </Button>
                </li>
              ))}
            </ul>

            {/* md+: table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Animal</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead className="hidden xl:table-cell">Acquisition</TableHead>
                    <TableHead className="hidden lg:table-cell">Location</TableHead>
                    <TableHead>Production (7d)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12 pr-4">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((animal) => (
                    <TableRow key={animal.id}>
                      <TableCell className="pl-4">
                        <Link href={`/livestock/${animal.id}`} className="font-medium text-foreground hover:underline">
                          {displayName(animal)}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {animal.tagNumber} · {animal.breed}
                        </div>
                      </TableCell>
                      <TableCell>
                        {TYPE_LABELS[animal.type]}
                        <div className="text-xs text-muted-foreground">{GENDER_LABELS[animal.gender]}</div>
                      </TableCell>
                      <TableCell className="tabular">{ageLabel(animal.dateOfBirth)}</TableCell>
                      <TableCell className="tabular text-right">
                        {animal.currentWeight ? `${formatNumber(animal.currentWeight)} kg` : "—"}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        {ACQUISITION_LABELS[animal.acquisitionMethod]}
                        <div className="text-xs text-muted-foreground">
                          {formatDate(animal.acquisitionDate)}
                          {animal.acquisitionCost ? ` · ${formatCurrency(animal.acquisitionCost)}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="hidden max-w-[180px] truncate lg:table-cell">{animal.location}</TableCell>
                      <TableCell>{productionCell(animal)}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_TONE[animal.status]}>{STATUS_LABELS[animal.status]}</Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">{rowMenu(animal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Card>

      <AnimalFormDialog open={formOpen} onOpenChange={setFormOpen} animal={editing} />
    </Page>
  );
}
