"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  FileText,
  Bird,
  Beef,
  ShoppingCart,
  ClipboardList,
  Package,
  Syringe,
  Calendar,
  TrendingUp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  mockBatches,
  mockSales,
  mockInventory,
  mockVaccinations,
  mockDailyLogs,
  mockProcurement,
} from "@/lib/mockData";
import { formatDate, formatCurrency } from "@/lib/mockData";

interface SearchResult {
  id: string;
  type:
    | "batch"
    | "sale"
    | "inventory"
    | "vaccination"
    | "dailyLog"
    | "procurement";
  title: string;
  subtitle: string;
  url: string;
  icon: React.ReactNode;
  badge?: string;
}

const categoryConfig = {
  batch: {
    label: "Poultry Batches",
    icon: <Bird className="h-4 w-4" />,
    color: "text-green-600",
  },
  sale: {
    label: "Sales Records",
    icon: <TrendingUp className="h-4 w-4" />,
    color: "text-blue-600",
  },
  inventory: {
    label: "Inventory Items",
    icon: <Package className="h-4 w-4" />,
    color: "text-purple-600",
  },
  vaccination: {
    label: "Vaccinations",
    icon: <Syringe className="h-4 w-4" />,
    color: "text-red-600",
  },
  dailyLog: {
    label: "Daily Logs",
    icon: <FileText className="h-4 w-4" />,
    color: "text-orange-600",
  },
  procurement: {
    label: "Procurement",
    icon: <ShoppingCart className="h-4 w-4" />,
    color: "text-indigo-600",
  },
};

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const router = useRouter();

  // Keyboard shortcut to open search (Cmd+K / Ctrl+K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  // Search function
  const searchResults = useMemo<SearchResult[]>(() => {
    if (!query.trim()) return [];

    const searchTerm = query.toLowerCase();
    const results: SearchResult[] = [];

    // Search batches
    mockBatches.forEach((batch) => {
      const matchFields = [
        batch.batchCode,
        batch.type,
        batch.breed,
        batch.supplier,
        batch.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        results.push({
          id: batch.id,
          type: "batch",
          title: batch.batchCode,
          subtitle: `${batch.breed} - ${batch.type} (${batch.currentCount} birds)`,
          url: `/dashboard/poultry/batches/${batch.id}`,
          icon: <Bird className="h-4 w-4" />,
          badge: batch.status,
        });
      }
    });

    // Search sales
    mockSales.forEach((sale) => {
      const matchFields = [
        sale.customer,
        sale.type,
        sale.status,
        sale.paymentMethod,
        sale.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        results.push({
          id: sale.id,
          type: "sale",
          title: sale.customer,
          subtitle: `${sale.type} - ${formatCurrency(sale.totalAmount)} (${formatDate(sale.date)})`,
          url: `/dashboard/sales/${sale.id}`,
          icon: <TrendingUp className="h-4 w-4" />,
          badge: sale.status,
        });
      }
    });

    // Search inventory
    mockInventory.forEach((item) => {
      const matchFields = [
        item.item,
        item.category,
        item.supplier,
        item.unit,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        const isLowStock = item.currentStock <= item.reorderLevel;
        results.push({
          id: item.id,
          type: "inventory",
          title: item.item,
          subtitle: `${item.currentStock} ${item.unit} - ${item.category}`,
          url: `/dashboard/inventory/${item.id}`,
          icon: <Package className="h-4 w-4" />,
          badge: isLowStock ? "LOW STOCK" : undefined,
        });
      }
    });

    // Search vaccinations
    mockVaccinations.forEach((vaccination) => {
      const matchFields = [
        vaccination.vaccineName,
        vaccination.batch.batchCode,
        vaccination.status,
        vaccination.dosage,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        results.push({
          id: vaccination.id,
          type: "vaccination",
          title: vaccination.vaccineName,
          subtitle: `${vaccination.batch.batchCode} - ${formatDate(vaccination.scheduledDate)}`,
          url: `/dashboard/poultry/vaccinations/${vaccination.id}`,
          icon: <Syringe className="h-4 w-4" />,
          badge: vaccination.status,
        });
      }
    });

    // Search daily logs (by date and observations)
    mockDailyLogs.forEach((log) => {
      const matchFields = [
        formatDate(log.date),
        log.observations,
        log.batchId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        results.push({
          id: log.id,
          type: "dailyLog",
          title: `Daily Log - ${formatDate(log.date)}`,
          subtitle: log.observations || `${log.mortality} deaths, ${log.eggsCollected} eggs`,
          url: `/dashboard/poultry/logs/${log.id}`,
          icon: <FileText className="h-4 w-4" />,
        });
      }
    });

    // Search procurement
    mockProcurement.forEach((proc) => {
      const matchFields = [
        proc.item,
        proc.category,
        proc.supplier,
        proc.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (matchFields.includes(searchTerm)) {
        results.push({
          id: proc.id,
          type: "procurement",
          title: proc.item,
          subtitle: `${proc.supplier} - ${formatCurrency(proc.totalAmount)}`,
          url: `/dashboard/procurement/${proc.id}`,
          icon: <ShoppingCart className="h-4 w-4" />,
          badge: proc.status,
        });
      }
    });

    return results.slice(0, 20); // Limit to 20 results
  }, [query]);

  // Group results by type
  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchResult[]> = {};
    searchResults.forEach((result) => {
      if (!groups[result.type]) {
        groups[result.type] = [];
      }
      groups[result.type].push(result);
    });
    return groups;
  }, [searchResults]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < searchResults.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (searchResults[selectedIndex]) {
          handleSelect(searchResults[selectedIndex]);
        }
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, searchResults, selectedIndex]);

  // Reset selected index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      // Add to recent searches
      setRecentSearches((prev) => {
        const updated = [result.title, ...prev.filter((s) => s !== result.title)];
        return updated.slice(0, 5); // Keep only 5 recent searches
      });

      // Navigate to result
      router.push(result.url);
      setOpen(false);
    },
    [router]
  );

  const handleClearQuery = () => {
    setQuery("");
  };

  return (
    <>
      {/* Search Trigger Button */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-ring hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="pointer-events-none ml-auto hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* Search Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-w-2xl p-0 gap-0"
          showCloseButton={false}
        >
          {/* Search Header with gradient border */}
          <div className="relative">
            <div className="absolute inset-0 rounded-t-xl bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 opacity-20 blur-sm" />
            <div className="relative border-b bg-background/95 backdrop-blur">
              <div className="flex items-center gap-3 px-4 py-3">
                <Search className="h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search batches, sales, inventory, vaccinations..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 border-0 bg-transparent p-0 text-base focus-visible:ring-0 focus-visible:ring-offset-0"
                  autoFocus
                />
                {query && (
                  <button
                    onClick={handleClearQuery}
                    className="rounded-md p-1 hover:bg-muted"
                  >
                    <X className="h-4 w-4 text-muted-foreground" />
                  </button>
                )}
                <kbd className="hidden h-6 select-none items-center gap-1 rounded border bg-muted px-2 font-mono text-[10px] font-medium opacity-100 sm:flex">
                  ESC
                </kbd>
              </div>
            </div>
          </div>

          {/* Search Results */}
          <div className="max-h-[400px] overflow-y-auto p-2">
            {!query && recentSearches.length > 0 && (
              <div className="mb-2 px-2 py-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Recent Searches
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {recentSearches.map((search, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="cursor-pointer hover:bg-muted"
                      onClick={() => setQuery(search)}
                    >
                      {search}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {query && searchResults.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 rounded-full bg-muted p-3">
                  <Search className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">No results found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try searching for batches, sales, or inventory items
                </p>
              </div>
            )}

            {query && searchResults.length > 0 && (
              <div className="space-y-3">
                {Object.entries(groupedResults).map(([type, results]) => (
                  <div key={type}>
                    <div className="mb-1.5 flex items-center gap-2 px-2 py-1">
                      <span className={cn("flex items-center gap-1.5 text-xs font-medium", categoryConfig[type as keyof typeof categoryConfig].color)}>
                        {categoryConfig[type as keyof typeof categoryConfig].icon}
                        {categoryConfig[type as keyof typeof categoryConfig].label}
                      </span>
                      <div className="h-px flex-1 bg-border" />
                    </div>
                    <div className="space-y-1">
                      {results.map((result, index) => {
                        const globalIndex = searchResults.indexOf(result);
                        const isSelected = globalIndex === selectedIndex;

                        return (
                          <button
                            key={result.id}
                            onClick={() => handleSelect(result)}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                              isSelected
                                ? "bg-green-50 dark:bg-green-950/20"
                                : "hover:bg-muted/50"
                            )}
                          >
                            <div
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-md",
                                isSelected
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {result.icon}
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-medium">
                                  {result.title}
                                </p>
                                {result.badge && (
                                  <Badge
                                    variant={
                                      result.badge === "ACTIVE" ||
                                      result.badge === "PAID" ||
                                      result.badge === "COMPLETED" ||
                                      result.badge === "DELIVERED"
                                        ? "default"
                                        : result.badge === "PENDING" ||
                                          result.badge === "SCHEDULED"
                                        ? "secondary"
                                        : result.badge === "LOW STOCK"
                                        ? "destructive"
                                        : "outline"
                                    }
                                    className="text-[10px]"
                                  >
                                    {result.badge}
                                  </Badge>
                                )}
                              </div>
                              <p className="truncate text-xs text-muted-foreground">
                                {result.subtitle}
                              </p>
                            </div>
                            {isSelected && (
                              <kbd className="hidden h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium sm:flex">
                                ↵
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer with keyboard hints */}
          {query && searchResults.length > 0 && (
            <div className="border-t bg-muted/30 px-4 py-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">
                      ↑↓
                    </kbd>
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">
                      ↵
                    </kbd>
                    <span>Select</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">
                      ESC
                    </kbd>
                    <span>Close</span>
                  </div>
                </div>
                <span>{searchResults.length} results</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
