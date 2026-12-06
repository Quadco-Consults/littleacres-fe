import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "#produce", label: "Produce" },
  { href: "#farm", label: "The farm" },
  { href: "#visit", label: "Visit & contact" },
];

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="relative size-10 shrink-0">
            <Image src="/logo.png" alt="" fill sizes="40px" className="object-contain" priority />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-base font-semibold text-foreground">Little Acres Ranch</span>
            <span className="hidden text-xs text-muted-foreground sm:block">Kuje, Abuja</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" render={<Link href="/login" />} nativeButton={false}>
            <span className="sm:hidden">Sign in</span>
            <span className="hidden sm:inline">Staff sign in</span>
          </Button>
          <Button render={<Link href="/order" />} nativeButton={false}>
            Order
          </Button>
        </div>
      </div>
    </header>
  );
}
