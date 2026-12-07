"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { useDB } from "@/lib/store";
import { cn } from "@/lib/utils";

const MAP_URL = "https://www.google.com/maps/search/?api=1&query=Kuje%2C%20Abuja%2C%20Nigeria";

/** Address, phone and email from farm settings, so edits in Settings show up here. */
export function ContactDetails({ className, compact = false }: { className?: string; compact?: boolean }) {
  const settings = useDB((db) => db.settings);
  const phoneHref = `tel:${settings.farmPhone.replace(/[^\d+]/g, "")}`;

  const rows = [
    { icon: MapPin, label: "Address", value: settings.farmAddress, href: MAP_URL, external: true },
    settings.farmPhone && { icon: Phone, label: "Phone", value: settings.farmPhone, href: phoneHref },
    settings.farmEmail && { icon: Mail, label: "Email", value: settings.farmEmail, href: `mailto:${settings.farmEmail}` },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string; href: string; external?: boolean }[];

  return (
    <address className={cn("not-italic", className)}>
      <ul className={cn(compact ? "space-y-1" : "space-y-2")}>
        {rows.map((r) => (
          <li key={r.label}>
            <a
              href={r.href}
              {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <r.icon className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0">
                {!compact && <span className="block text-xs text-muted-foreground">{r.label}</span>}
                <span className="block text-sm font-medium break-words text-foreground">
                  {r.value}
                  {r.external && <span className="sr-only"> (opens Google Maps)</span>}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </address>
  );
}
