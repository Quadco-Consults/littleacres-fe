"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Page, PageHeader } from "@/components/shared/Page";
import { PpeRegister } from "@/components/accounting/assets/PpeRegister";
import { BiologicalAssets } from "@/components/accounting/assets/BiologicalAssets";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDB } from "@/lib/store";
import { formatDate } from "@/lib/format";

type Tab = "PPE" | "BIO";

export default function AssetsPage() {
  const lockedThrough = useDB((d) => d.ledger.accountingSettings.lockedThrough);
  const [tab, setTab] = useState<Tab>("PPE");

  return (
    <Page>
      <PageHeader
        title="Assets"
        description="Fixed-asset register with monthly depreciation, and the farm’s living animals measured at fair value less costs to sell."
        meta={
          lockedThrough ? (
            <Badge variant="neutral">
              <Lock aria-hidden /> Locked through {formatDate(lockedThrough)}
            </Badge>
          ) : undefined
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="gap-6">
        <TabsList className="h-auto! w-full flex-wrap sm:w-fit">
          <TabsTrigger value="PPE">
            Property, plant &amp; equipment <span className="hidden text-muted-foreground sm:inline">(IAS 16)</span>
          </TabsTrigger>
          <TabsTrigger value="BIO">
            Biological assets <span className="hidden text-muted-foreground sm:inline">(IAS 41)</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="PPE">
          <PpeRegister />
        </TabsContent>
        <TabsContent value="BIO">
          <BiologicalAssets />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
