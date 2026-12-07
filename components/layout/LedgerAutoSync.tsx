"use client";

import { useEffect } from "react";
import { useDB } from "@/lib/store";
import { syncAccounts } from "@/lib/accounting/actions";

/**
 * Keeps the general ledger in step with operations: whenever a sale, order,
 * purchase, daily log or stock count changes, the implied journals are
 * posted (or reversed) shortly after. Renders nothing.
 */
export function LedgerAutoSync() {
  const sales = useDB((d) => d.sales);
  const orders = useDB((d) => d.orders);
  const procurement = useDB((d) => d.procurement);
  const dailyLogs = useDB((d) => d.dailyLogs);
  const farmDayLogs = useDB((d) => d.farmDayLogs);
  const reconciliations = useDB((d) => d.reconciliations);
  const fixedAssets = useDB((d) => d.ledger.fixedAssets);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        syncAccounts({ includeStockTrueUp: false });
      } catch (e) {
        console.warn("Ledger sync skipped:", e);
      }
    }, 600);
    return () => window.clearTimeout(t);
  }, [sales, orders, procurement, dailyLogs, farmDayLogs, reconciliations, fixedAssets]);

  return null;
}
