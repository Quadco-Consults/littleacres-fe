"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, LogOut, Menu, ShieldAlert, Settings, User, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDB, useHydrated } from "@/lib/store";
import { signOut } from "@/lib/data/actions";
import { ROLE_LABELS, type Role, type Session } from "@/lib/data/types";
import { ACCOUNT_NAV, canAccess, mobileTabsFor, navGroupsFor, navItemFor, type NavItem } from "@/lib/nav";
import { initials } from "@/lib/format";
import { lowStockItems, dueVaccinations } from "@/lib/data/metrics";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { LedgerAutoSync } from "@/components/layout/LedgerAutoSync";
import { EmptyState, Page } from "@/components/shared/Page";

// ------------------------------------------------------------------ brand

function Brand({ farmName, inverse }: { farmName: string; inverse?: boolean }) {
  return (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-white/20">
        <Image src="/logo.png" alt="" fill sizes="40px" className="object-contain" priority />
      </span>
      <span className="min-w-0">
        <span className={cn("block truncate text-sm font-semibold", inverse ? "text-white" : "text-foreground")}>
          {farmName}
        </span>
        <span className={cn("block text-xs", inverse ? "text-sidebar-muted" : "text-muted-foreground")}>
          Farm Management
        </span>
      </span>
    </Link>
  );
}

// ---------------------------------------------------------------- sidebar

function NavLink({ item, active, badge, onNavigate }: { item: NavItem; active: boolean; badge?: number; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors lg:min-h-9",
        "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
        active
          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <item.icon className="size-[18px] shrink-0" aria-hidden />
      <span className="flex-1 truncate">{item.name}</span>
      {!!badge && (
        <span
          className={cn(
            "tabular flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
            active ? "bg-white/25 text-white" : "bg-harvest text-white"
          )}
          aria-label={`${badge} need attention`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

function SidebarNav({ session, onNavigate }: { session: Session; onNavigate?: () => void }) {
  const pathname = usePathname();
  const inventory = useDB((d) => d.inventory);
  const vaccinations = useDB((d) => d.vaccinations);
  const badges: Record<string, number> = {
    "/inventory": lowStockItems(inventory).length,
    "/vaccinations": dueVaccinations(vaccinations, 3).length,
  };
  const current = navItemFor(pathname)?.href;

  return (
    <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navGroupsFor(session.role).map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">{group.label}</p>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <NavLink key={item.href} item={item} active={current === item.href} badge={badges[item.href]} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ session, onNavigate }: { session: Session; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="space-y-1 border-t border-sidebar-border p-3">
      {ACCOUNT_NAV.filter((n) => n.roles.includes(session.role)).map((item) => (
        <NavLink key={item.href} item={item} active={pathname.startsWith(item.href)} onNavigate={onNavigate} />
      ))}
      <div className="mt-2 flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-semibold text-white">
          {initials(session.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{session.name}</p>
          <p className="truncate text-xs text-sidebar-muted">{ROLE_LABELS[session.role]}</p>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------- user menu

function UserMenu({ session }: { session: Session }) {
  const router = useRouter();
  const logout = () => {
    signOut();
    toast.success("Signed out");
    router.replace("/login");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex size-11 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:size-9"
        aria-label="Account menu"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {initials(session.name)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2 py-2">
          <p className="truncate text-sm font-medium">{session.name}</p>
          <p className="truncate text-xs text-muted-foreground">{session.email}</p>
          <p className="mt-1 text-xs font-medium text-primary">{ROLE_LABELS[session.role]}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/profile")}>
          <User className="size-4" aria-hidden /> Profile
        </DropdownMenuItem>
        {canAccess(session.role, "/settings") && (
          <DropdownMenuItem onClick={() => router.push("/settings")}>
            <Settings className="size-4" aria-hidden /> Settings
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={logout}>
          <LogOut className="size-4" aria-hidden /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ------------------------------------------------------------ top bar

function TopBar({ session, onOpenMenu }: { session: Session; onOpenMenu: () => void }) {
  const pathname = usePathname();
  const current = navItemFor(pathname);
  const canLog = canAccess(session.role, "/daily-log");

  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="flex h-14 items-center gap-2 px-2 sm:px-4 lg:h-16 lg:px-8">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMenu} aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
        <p className="min-w-0 flex-1 truncate text-base font-semibold lg:hidden">{current?.name ?? "Little Acres"}</p>
        <div className="hidden flex-1 lg:block">
          <GlobalSearch />
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="lg:hidden">
            <GlobalSearch />
          </div>
          {canLog && pathname !== "/daily-log" && (
            <Button render={<Link href="/daily-log" />} nativeButton={false} className="hidden sm:inline-flex">
              <BookOpen aria-hidden /> Log today
            </Button>
          )}
          <UserMenu session={session} />
        </div>
      </div>
    </header>
  );
}

// ------------------------------------------------------- mobile tab bar

function MobileTabBar({ session, onMore }: { session: Session; onMore: () => void }) {
  const pathname = usePathname();
  const current = navItemFor(pathname)?.href;
  const tabs = mobileTabsFor(session.role);
  const moreActive = !tabs.some((t) => t.href === current);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5">
        {tabs.map((tab) => {
          const active = current === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-secondary")}>
                <tab.icon className="size-5" aria-hidden />
              </span>
              {tab.short ?? tab.name}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          className={cn(
            "flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium",
            moreActive ? "text-primary" : "text-muted-foreground"
          )}
        >
          <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", moreActive && "bg-secondary")}>
            <Menu className="size-5" aria-hidden />
          </span>
          More
        </button>
      </div>
    </nav>
  );
}

// ------------------------------------------------------------ drawer

function MobileDrawer({ open, onClose, session, farmName }: { open: boolean; onClose: () => void; session: Session; farmName: string }) {
  const pathname = usePathname();
  useEffect(onClose, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
      <div
        className={cn("absolute inset-0 bg-black/50 transition-opacity duration-200", open ? "opacity-100" : "opacity-0")}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className={cn(
          "absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col bg-sidebar pt-[env(safe-area-inset-top)] shadow-2xl transition-transform duration-250 ease-out",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-sidebar-border px-4">
          <Brand farmName={farmName} inverse />
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>
        {open && <SidebarNav session={session} onNavigate={onClose} />}
        <SidebarFooter session={session} onNavigate={onClose} />
      </aside>
    </div>
  );
}

// ------------------------------------------------------------- shell

function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:pl-64" aria-busy="true" aria-label="Loading">
      <div className="fixed inset-y-0 left-0 hidden w-64 bg-sidebar lg:block" />
      <div className="h-14 border-b lg:h-16" />
      <Page>
        <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </Page>
    </div>
  );
}

function NoAccess({ role }: { role: Role }) {
  return (
    <Page>
      <EmptyState
        icon={ShieldAlert}
        title="You don’t have access to this page"
        description={`Your role (${ROLE_LABELS[role]}) can’t open this section. Ask the farm owner if you need access.`}
        action={
          <Button render={<Link href="/dashboard" />} nativeButton={false}>
            Back to dashboard
          </Button>
        }
      />
    </Page>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const session = useDB((d) => d.session);
  const farmName = useDB((d) => d.settings.farmName);
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !session) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session, router, pathname]);

  // Data lives in the browser, so nothing data-driven renders until it is loaded.
  if (!hydrated || !session) return <ShellSkeleton />;

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-sidebar lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <Brand farmName={farmName} inverse />
        </div>
        <SidebarNav session={session} />
        <SidebarFooter session={session} />
      </aside>

      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} session={session} farmName={farmName} />

      <TopBar session={session} onOpenMenu={() => setMenuOpen(true)} />

      <main id="main" tabIndex={-1} className="pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none lg:pb-0">
        {canAccess(session.role, pathname) ? children : <NoAccess role={session.role} />}
      </main>

      <MobileTabBar session={session} onMore={() => setMenuOpen(true)} />
      <LedgerAutoSync />
    </div>
  );
}
