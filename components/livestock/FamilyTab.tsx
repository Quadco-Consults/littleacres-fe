"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Baby, ChevronRight, Users } from "lucide-react";
import { useDB } from "@/lib/store";
import type { Livestock } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/shared/Page";
import { SectionCard } from "./parts";
import { GENDER_LABELS, displayName, offspringOf } from "./utils";

function RelativeLink({ animal, role, detail }: { animal: Livestock; role?: string; detail: string }) {
  return (
    <Link
      href={`/livestock/${animal.id}`}
      className="flex min-h-14 items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="min-w-0 flex-1">
        {role && <p className="text-xs text-muted-foreground">{role}</p>}
        <p className="truncate font-medium text-foreground">{displayName(animal)}</p>
        <p className="truncate text-xs text-muted-foreground">{detail}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

export function FamilyTab({ animal }: { animal: Livestock }) {
  const livestock = useDB((db) => db.livestock);
  const mother = animal.motherId ? livestock.find((a) => a.id === animal.motherId) : undefined;
  const father = animal.fatherId ? livestock.find((a) => a.id === animal.fatherId) : undefined;
  const offspring = useMemo(
    () => offspringOf(livestock, animal.id).sort((a, b) => new Date(b.dateOfBirth).getTime() - new Date(a.dateOfBirth).getTime()),
    [livestock, animal.id]
  );

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SectionCard title="Parents">
        {mother || father ? (
          <div className="space-y-3">
            {mother && <RelativeLink animal={mother} role="Dam (mother)" detail={`${mother.tagNumber} · ${mother.breed}`} />}
            {father && <RelativeLink animal={father} role="Sire (father)" detail={`${father.tagNumber} · ${father.breed}`} />}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No parents on record"
            description="Parents can be linked for animals born on the farm (Edit animal)."
            className="py-8"
          />
        )}
      </SectionCard>

      <SectionCard title={`Offspring (${offspring.length})`}>
        {offspring.length === 0 ? (
          <EmptyState icon={Baby} title="No offspring on the farm" className="py-8" />
        ) : (
          <div className="space-y-3">
            {offspring.map((child) => (
              <RelativeLink
                key={child.id}
                animal={child}
                detail={`${GENDER_LABELS[child.gender]} · ${child.breed} · Born ${formatDate(child.dateOfBirth)}`}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
