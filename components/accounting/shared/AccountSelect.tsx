"use client";

import { useMemo } from "react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASS_LABELS } from "@/lib/accounting/chartOfAccounts";
import type { Account, AccountClass } from "@/lib/accounting/types";

const CLASSES: AccountClass[] = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];

/** Account picker grouped by class, showing code + name. Inactive accounts are hidden unless already selected. */
export function AccountSelect({
  accounts,
  value,
  onChange,
  id,
  invalid,
  placeholder = "Choose account",
  filter,
}: {
  accounts: Account[];
  value: string;
  onChange: (code: string) => void;
  id?: string;
  invalid?: boolean;
  placeholder?: string;
  filter?: (a: Account) => boolean;
}) {
  const groups = useMemo(
    () =>
      CLASSES.map((c) => ({
        cls: c,
        items: accounts.filter((a) => a.class === c && (a.active || a.code === value) && (!filter || filter(a))),
      })).filter((g) => g.items.length),
    [accounts, value, filter]
  );
  const selected = accounts.find((a) => a.code === value);
  return (
    <Select value={value || null} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger id={id} aria-invalid={invalid || undefined} aria-label={placeholder}>
        <SelectValue>
          {selected ? (
            <span className="truncate">
              <span className="tabular text-muted-foreground">{selected.code}</span> {selected.name}
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-80">
        {groups.map((g) => (
          <SelectGroup key={g.cls}>
            <SelectLabel>{CLASS_LABELS[g.cls]}</SelectLabel>
            {g.items.map((a) => (
              <SelectItem key={a.code} value={a.code}>
                <span className="tabular text-muted-foreground">{a.code}</span> {a.name}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
