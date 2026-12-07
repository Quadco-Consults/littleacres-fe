import { addMonths, format, startOfMonth } from "date-fns";
import { ACC } from "@/lib/accounting/chartOfAccounts";
import { accumulatedDepreciation } from "@/lib/accounting/sync";
import type { Account, FixedAsset } from "@/lib/accounting/types";

export type AssetCategory = "LAND" | "BUILDINGS" | "EQUIPMENT" | "VEHICLES";

export const CATEGORIES: { value: AssetCategory; label: string; assetAccount: string; accumDepAccount: string }[] = [
  { value: "LAND", label: "Land", assetAccount: ACC.LAND, accumDepAccount: ACC.ACCDEP_BUILDINGS },
  { value: "BUILDINGS", label: "Buildings, pens & poultry houses", assetAccount: ACC.BUILDINGS, accumDepAccount: ACC.ACCDEP_BUILDINGS },
  { value: "EQUIPMENT", label: "Farm equipment & machinery", assetAccount: ACC.EQUIPMENT, accumDepAccount: ACC.ACCDEP_EQUIPMENT },
  { value: "VEHICLES", label: "Motor vehicles", assetAccount: ACC.VEHICLES, accumDepAccount: ACC.ACCDEP_VEHICLES },
];

export const PPE_COST_ACCOUNTS: string[] = [ACC.LAND, ACC.BUILDINGS, ACC.EQUIPMENT, ACC.VEHICLES];
export const PPE_ACCDEP_ACCOUNTS: string[] = [ACC.ACCDEP_BUILDINGS, ACC.ACCDEP_EQUIPMENT, ACC.ACCDEP_VEHICLES];

export function categoryFor(assetAccount: string): AssetCategory | null {
  return CATEGORIES.find((c) => c.assetAccount === assetAccount)?.value ?? null;
}

export function categoryLabel(assetAccount: string, accounts: Account[]): string {
  return CATEGORIES.find((c) => c.assetAccount === assetAccount)?.label ?? accounts.find((a) => a.code === assetAccount)?.name ?? assetAccount;
}

/** 300 → "25 yrs", 30 → "2 yrs 6 mths", 0 → "Not depreciated". */
export function formatLife(months: number): string {
  if (months <= 0) return "Not depreciated";
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(`${y} ${y === 1 ? "yr" : "yrs"}`);
  if (m) parts.push(`${m} ${m === 1 ? "mth" : "mths"}`);
  return parts.join(" ");
}

export function currentMonth(today = new Date()) {
  return format(today, "yyyy-MM");
}

/** Depreciation is posted for a month once it has ended. */
export function lastClosedMonth(today = new Date()) {
  return format(addMonths(startOfMonth(today), -1), "yyyy-MM");
}

export type AssetStatus = "IN_USE" | "FULLY_DEPRECIATED" | "DISPOSED";

export const STATUS_META: Record<AssetStatus, { label: string; variant: "success" | "warning" | "neutral" }> = {
  IN_USE: { label: "In use", variant: "success" },
  FULLY_DEPRECIATED: { label: "Fully depreciated", variant: "warning" },
  DISPOSED: { label: "Disposed", variant: "neutral" },
};

export interface AssetRow {
  asset: FixedAsset;
  category: string;
  accDep: number;
  carrying: number;
  status: AssetStatus;
  fromProcurement: boolean;
}

export function assetRow(asset: FixedAsset, accounts: Account[], month = currentMonth()): AssetRow {
  const through = asset.disposedOn ? asset.disposedOn.slice(0, 7) : month;
  const accDep = accumulatedDepreciation(asset, through);
  const depreciable = asset.cost - asset.residualValue;
  const status: AssetStatus = asset.disposedOn
    ? "DISPOSED"
    : asset.usefulLifeMonths > 0 && accDep >= depreciable
      ? "FULLY_DEPRECIATED"
      : "IN_USE";
  return {
    asset,
    category: categoryLabel(asset.assetAccount, accounts),
    accDep,
    carrying: asset.disposedOn ? 0 : asset.cost - accDep,
    status,
    fromProcurement: !!asset.sourceKey?.startsWith("purchase:"),
  };
}
