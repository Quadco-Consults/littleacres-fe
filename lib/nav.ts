import {
  Activity,
  Beef,
  Bird,
  BookOpen,
  BookText,
  Building2,
  FileSpreadsheet,
  Landmark,
  ListTree,
  Scale,
  ClipboardCheck,
  ClipboardList,
  Egg,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Syringe,
  User,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/data/types";

export interface NavItem {
  name: string;
  /** Short label for the mobile tab bar */
  short?: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
  description: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const ALL: Role[] = ["OWNER", "MANAGER", "FIELD_WORKER", "VET", "ACCOUNTANT"];

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { name: "Dashboard", short: "Home", href: "/dashboard", icon: LayoutDashboard, roles: ALL, description: "Farm performance at a glance" },
      { name: "Analytics", href: "/analytics", icon: Activity, roles: ["OWNER", "MANAGER", "ACCOUNTANT"], description: "Trends and performance reports" },
    ],
  },
  {
    label: "Poultry",
    items: [
      { name: "Daily Log", short: "Log", href: "/daily-log", icon: BookOpen, roles: ["OWNER", "MANAGER", "FIELD_WORKER"], description: "Record mortality, feed and eggs" },
      { name: "Batches", href: "/batches", icon: Bird, roles: ALL, description: "Flocks, counts and performance" },
      { name: "Production", short: "Eggs", href: "/production", icon: Egg, roles: ["OWNER", "MANAGER", "FIELD_WORKER", "ACCOUNTANT"], description: "Egg collection and grading" },
      { name: "Vaccinations", short: "Vaccines", href: "/vaccinations", icon: Syringe, roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET"], description: "Schedule and health tracking" },
    ],
  },
  {
    label: "Livestock",
    items: [
      { name: "Cattle & Small Ruminants", short: "Livestock", href: "/livestock", icon: Beef, roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET"], description: "Animal registry, milk and health" },
    ],
  },
  {
    label: "Stores",
    items: [
      { name: "Inventory", href: "/inventory", icon: Warehouse, roles: ["OWNER", "MANAGER", "FIELD_WORKER"], description: "Feed, medicine and supplies" },
      { name: "Stock Count", href: "/reconciliation", icon: ClipboardCheck, roles: ["OWNER", "MANAGER"], description: "Physical count vs system stock" },
      { name: "Procurement", href: "/procurement", icon: Package, roles: ["OWNER", "MANAGER", "ACCOUNTANT"], description: "Purchases and deliveries" },
    ],
  },
  {
    label: "Accounting",
    items: [
      { name: "Accounting overview", short: "Accounts", href: "/accounting", icon: Landmark, roles: ["OWNER", "ACCOUNTANT"], description: "Books, period close and IFRS reporting" },
      { name: "Journals", href: "/accounting/journals", icon: BookText, roles: ["OWNER", "ACCOUNTANT"], description: "General journal and manual entries" },
      { name: "Financial statements", short: "Statements", href: "/accounting/statements", icon: FileSpreadsheet, roles: ["OWNER", "ACCOUNTANT"], description: "IFRS profit or loss, financial position, cash flows" },
      { name: "Chart of accounts", href: "/accounting/accounts", icon: ListTree, roles: ["OWNER", "ACCOUNTANT"], description: "Accounts, balances and ledgers" },
      { name: "Receivables & payables", href: "/accounting/receivables", icon: Scale, roles: ["OWNER", "ACCOUNTANT"], description: "Ageing and expected credit losses" },
      { name: "Assets", href: "/accounting/assets", icon: Building2, roles: ["OWNER", "ACCOUNTANT"], description: "Fixed assets (IAS 16) and biological assets (IAS 41)" },
    ],
  },
  {
    label: "Business",
    items: [
      { name: "Sales", href: "/sales", icon: ShoppingCart, roles: ["OWNER", "MANAGER", "ACCOUNTANT"], description: "Egg and bird sales" },
      { name: "Customer Orders", short: "Orders", href: "/orders", icon: ClipboardList, roles: ["OWNER", "MANAGER", "ACCOUNTANT"], description: "Online orders from customers" },
      { name: "Financial", href: "/financial", icon: Wallet, roles: ["OWNER", "ACCOUNTANT"], description: "Revenue, expenses and profit" },
    ],
  },
];

export const ACCOUNT_NAV: NavItem[] = [
  { name: "Profile", href: "/profile", icon: User, roles: ALL, description: "Your account" },
  { name: "Settings", href: "/settings", icon: Settings, roles: ["OWNER", "MANAGER"], description: "Farm configuration" },
];

export const ALL_NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...ACCOUNT_NAV];

/** Bottom tab bar on phones (≤4 + "More"), chosen per role so the main job is one tap away. */
const MOBILE_TABS: Record<Role, string[]> = {
  OWNER: ["/dashboard", "/daily-log", "/batches", "/sales"],
  MANAGER: ["/dashboard", "/daily-log", "/batches", "/inventory"],
  FIELD_WORKER: ["/dashboard", "/daily-log", "/batches", "/inventory"],
  VET: ["/dashboard", "/vaccinations", "/batches", "/livestock"],
  ACCOUNTANT: ["/dashboard", "/accounting", "/accounting/journals", "/accounting/statements"],
};

export function mobileTabsFor(role: Role): NavItem[] {
  return MOBILE_TABS[role].map((href) => ALL_NAV.find((n) => n.href === href)!).filter(Boolean);
}

export function navGroupsFor(role: Role): NavGroup[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter(
    (g) => g.items.length > 0
  );
}

/** The nav item that owns a pathname (matches nested routes like /batches/[id]). */
export function navItemFor(pathname: string): NavItem | undefined {
  return ALL_NAV.filter((n) => pathname === n.href || pathname.startsWith(n.href + "/")).sort(
    (a, b) => b.href.length - a.href.length
  )[0];
}

export function canAccess(role: Role, pathname: string): boolean {
  const item = navItemFor(pathname);
  return item ? item.roles.includes(role) : true;
}
