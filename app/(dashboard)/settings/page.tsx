"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/shared/Page";
import {
  AlertsSection,
  DemoDataSection,
  FarmProfileSection,
  FinanceSection,
  PoultrySection,
  RegionalSection,
} from "@/components/settings/sections";
import { updateDB, useDB, useHydrated } from "@/lib/store";
import type { FarmSettings } from "@/lib/data/types";

const NAV = [
  { id: "farm", label: "Farm profile" },
  { id: "poultry", label: "Poultry & feed" },
  { id: "finance", label: "Sales & finance" },
  { id: "alerts", label: "Alerts" },
  { id: "regional", label: "Regional format" },
  { id: "data", label: "Demo data" },
];

/** Remount a section when its saved values change (after save, reset or another tab). */
function keyOf(settings: FarmSettings, keys: (keyof FarmSettings)[]) {
  return JSON.stringify(keys.map((k) => settings[k]));
}

export default function SettingsPage() {
  const settings = useDB((db) => db.settings);
  const hydrated = useHydrated();

  const save = useCallback((patch: Partial<FarmSettings>, message: string) => {
    updateDB((db) => ({ ...db, settings: { ...db.settings, ...patch } }));
    toast.success(message);
  }, []);

  return (
    <Page className="max-w-5xl">
      <PageHeader title="Settings" description="Farm details and the defaults used across logs, stock and sales." />

      <div className="grid gap-6 lg:grid-cols-[12rem_1fr]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {NAV.map((n) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  className="block rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {hydrated ? (
          <div className="min-w-0 space-y-6">
            <FarmProfileSection
              key={keyOf(settings, ["farmName", "farmAddress", "farmPhone", "farmEmail", "farmLogo"])}
              settings={settings}
              onSave={save}
            />
            <PoultrySection
              key={keyOf(settings, [
                "kgPerBag",
                "feedPricePerBag",
                "layerMaturityWeeks",
                "mortalityAlertPercent",
                "eggsPerCrate",
                "eggWeightG",
                "broilerTargetWeightKg",
              ])}
              settings={settings}
              onSave={save}
            />
            <FinanceSection
              key={keyOf(settings, ["taxRatePercent", "paymentTermsDays"])}
              settings={settings}
              onSave={save}
            />
            <AlertsSection key={keyOf(settings, ["notifications"])} settings={settings} onSave={save} />
            <RegionalSection />
            <DemoDataSection />
          </div>
        ) : (
          <div className="min-w-0 space-y-6" aria-busy="true" aria-label="Loading settings">
            {NAV.slice(0, 3).map((n) => (
              <div key={n.id} className="h-64 animate-pulse rounded-xl border bg-muted/50" />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
