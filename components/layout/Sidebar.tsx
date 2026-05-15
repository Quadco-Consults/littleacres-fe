"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Bird,
  FileText,
  Menu,
  X,
  Egg,
  Activity,
  Home,
  DollarSign,
  ShoppingCart,
  Package,
  Warehouse,
  ClipboardList,
  BookOpen,
  Beef,
  Syringe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  userRole: string;
  userName: string;
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET", "ACCOUNTANT"],
  },
  {
    name: "Daily Log",
    href: "/daily-log",
    icon: BookOpen,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER"],
  },
  {
    name: "Livestock",
    href: "/livestock",
    icon: Beef,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET"],
  },
  {
    name: "Batches",
    href: "/batches",
    icon: Bird,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET", "ACCOUNTANT"],
  },
  {
    name: "Vaccinations",
    href: "/vaccinations",
    icon: Syringe,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER", "VET"],
  },
  {
    name: "Production",
    href: "/production",
    icon: Egg,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER", "ACCOUNTANT"],
  },
  {
    name: "Analytics",
    href: "/analytics",
    icon: Activity,
    roles: ["OWNER", "MANAGER", "ACCOUNTANT"],
  },
  {
    name: "Financial",
    href: "/financial",
    icon: DollarSign,
    roles: ["OWNER", "MANAGER", "ACCOUNTANT"],
  },
  {
    name: "Sales",
    href: "/sales",
    icon: ShoppingCart,
    roles: ["OWNER", "MANAGER", "ACCOUNTANT"],
  },
  {
    name: "Orders",
    href: "/orders",
    icon: ClipboardList,
    roles: ["OWNER", "MANAGER", "ACCOUNTANT"],
  },
  {
    name: "Procurement",
    href: "/procurement",
    icon: Package,
    roles: ["OWNER", "MANAGER", "ACCOUNTANT"],
  },
  {
    name: "Inventory",
    href: "/inventory",
    icon: Warehouse,
    roles: ["OWNER", "MANAGER", "FIELD_WORKER"],
  },
];

export function Sidebar({ userRole, userName }: SidebarProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const allowedNavigation = navigation.filter((item) =>
    item.roles.includes(userRole)
  );

  const NavLinks = () => (
    <>
      {allowedNavigation.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={() => setIsMobileMenuOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="h-5 w-5" />
            {item.name}
          </Link>
        );
      })}
    </>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-background border-b px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="relative h-10 w-10">
            <Image
              src="/logo.png"
              alt="Little Acres Ranch"
              fill
              className="object-contain"
            />
          </div>
          <div>
            <div className="font-semibold text-sm">Little Acres Ranch</div>
            <div className="text-xs text-muted-foreground">Farm System</div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </Button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-40 w-64 border-r bg-background transition-transform duration-200 ease-in-out lg:translate-x-0",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center gap-3 border-b px-4 bg-gradient-to-r from-green-50 to-white">
            <div className="relative h-12 w-12 flex-shrink-0">
              <Image
                src="/logo.png"
                alt="Little Acres Ranch"
                fill
                className="object-contain drop-shadow-md"
              />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">Little Acres Ranch</div>
              <div className="text-xs text-muted-foreground">Farm System</div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            <NavLinks />
          </nav>

          {/* User Info */}
          <div className="border-t p-4 bg-gradient-to-b from-white to-green-50/30">
            <div className="rounded-lg bg-green-100 px-3 py-3 border border-green-200">
              <p className="text-sm font-medium truncate text-green-900">{userName}</p>
              <p className="text-xs text-green-700">
                {userRole.replace("_", " ")}
              </p>
            </div>
            <div className="mt-3 text-xs text-center text-green-700 font-medium bg-green-50 py-2 rounded">
              Frontend Demo Mode
            </div>
          </div>
        </div>
      </aside>

      {/* Spacer for desktop */}
      <div className="hidden lg:block lg:w-64" />
    </>
  );
}
