"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Beef, Bird, ClipboardList, CornerDownLeft, Search, ShoppingCart, Syringe, Warehouse, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useDB } from "@/lib/store";
import { ALL_NAV, canAccess } from "@/lib/nav";
import { formatCurrency, formatDate } from "@/lib/format";
import type { FarmDB } from "@/lib/data/types";

interface Result {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
}

function buildResults(db: FarmDB, q: string): Result[] {
  const role = db.session?.role ?? "OWNER";
  const term = q.trim().toLowerCase();
  const has = (...fields: (string | number | undefined | null)[]) =>
    fields.filter((f) => f !== undefined && f !== null).join(" ").toLowerCase().includes(term);

  const pages: Result[] = ALL_NAV.filter((n) => n.roles.includes(role))
    .filter((n) => !term || has(n.name, n.description))
    .map((n) => ({ id: n.href, group: "Go to", title: n.name, subtitle: n.description, href: n.href, icon: n.icon }));
  if (!term) return pages.slice(0, 8);

  const records: Result[] = [
    ...db.batches
      .filter((b) => has(b.batchCode, b.breed, b.type, b.supplier))
      .map((b) => ({
        id: b.id,
        group: "Batches",
        title: b.batchCode,
        subtitle: `${b.breed} · ${b.currentCount.toLocaleString()} birds`,
        href: `/batches/${b.id}`,
        icon: Bird,
      })),
    ...db.livestock
      .filter((a) => has(a.tagNumber, a.name, a.breed, a.type))
      .map((a) => ({
        id: a.id,
        group: "Livestock",
        title: a.name ? `${a.name} (${a.tagNumber})` : a.tagNumber,
        subtitle: `${a.breed} · ${a.location}`,
        href: `/livestock/${a.id}`,
        icon: Beef,
      })),
    ...db.sales
      .filter((s) => has(s.customer, s.type, s.notes))
      .map((s) => ({
        id: s.id,
        group: "Sales",
        title: s.customer,
        subtitle: `${formatCurrency(s.totalAmount)} · ${formatDate(s.date)}`,
        href: "/sales",
        icon: ShoppingCart,
      })),
    ...db.orders
      .filter((o) => has(o.orderNumber, o.customerName, o.customerPhone))
      .map((o) => ({
        id: o.id,
        group: "Orders",
        title: `${o.orderNumber} · ${o.customerName}`,
        subtitle: `${formatCurrency(o.total)} · ${o.orderStatus.toLowerCase()}`,
        href: "/orders",
        icon: ClipboardList,
      })),
    ...db.inventory
      .filter((i) => has(i.item, i.category, i.supplier))
      .map((i) => ({
        id: i.id,
        group: "Inventory",
        title: i.item,
        subtitle: `${i.currentStock} ${i.unit} in stock`,
        href: "/inventory",
        icon: Warehouse,
      })),
    ...db.vaccinations
      .filter((v) => has(v.vaccineName, v.batchCode))
      .map((v) => ({
        id: v.id,
        group: "Vaccinations",
        title: v.vaccineName,
        subtitle: `${v.batchCode} · ${formatDate(v.scheduledDate)}`,
        href: "/vaccinations",
        icon: Syringe,
      })),
  ].filter((r) => canAccess(role, r.href));

  return [...pages, ...records].slice(0, 30);
}

export function GlobalSearch() {
  const router = useRouter();
  const db = useDB((d) => d);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => buildResults(db, query), [db, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (r: Result | undefined) => {
    if (!r) return;
    setOpen(false);
    router.push(r.href);
  };

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(0);
    }
  };

  let lastGroup = "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 items-center justify-center gap-2 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:h-9 md:w-full md:max-w-sm md:justify-start md:border md:bg-card md:px-3 md:shadow-xs"
        aria-label="Search"
      >
        <Search className="size-5 md:size-4" aria-hidden />
        <span className="hidden flex-1 text-left text-sm md:inline">Search batches, animals, sales…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 font-mono text-[11px] text-muted-foreground md:inline">⌘K</kbd>
      </button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl gap-0 p-0 sm:p-0" showCloseButton={false}>
          <DialogTitle className="sr-only">Search</DialogTitle>
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, results.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  go(results[active]);
                }
              }}
              placeholder="Search batches, animals, customers, stock…"
              className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
              aria-label="Search query"
              role="combobox"
              aria-expanded
              aria-controls="search-results"
            />
          </div>
          <div ref={listRef} id="search-results" role="listbox" className="max-h-[60dvh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <p className="px-3 py-10 text-center text-sm text-muted-foreground">No matches for “{query}”.</p>
            ) : (
              results.map((r, i) => {
                const header = r.group !== lastGroup ? r.group : null;
                lastGroup = r.group;
                return (
                  <div key={`${r.group}-${r.id}`}>
                    {header && (
                      <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {header}
                      </p>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(r)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left",
                        i === active ? "bg-secondary text-secondary-foreground" : "text-foreground"
                      )}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <r.icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{r.subtitle}</span>
                      </span>
                      {i === active && <CornerDownLeft className="size-4 text-muted-foreground" aria-hidden />}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
