import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, MapPin, ShoppingBasket, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { ProduceSection } from "@/components/landing/ProduceSection";
import { ContactDetails } from "@/components/landing/ContactDetails";

export const metadata: Metadata = {
  title: { absolute: "Little Acres Ranch · Fresh eggs, milk and poultry in Kuje, Abuja" },
  description:
    "Little Acres Ranch is a working livestock farm in Kuje, Abuja. Order farm-fresh eggs, milk, broilers and point-of-lay pullets for delivery across Kuje and nearby Abuja.",
};

const PROMISES = [
  { icon: Truck, text: "Delivered across Kuje and nearby Abuja" },
  { icon: ClipboardCheck, text: "Every flock logged daily: feed, health and eggs" },
  { icon: MapPin, text: "Visit the farm by appointment" },
];

const PRACTICES = [
  {
    title: "Layers for table eggs",
    body: "Our laying flocks are raised on the farm from day-old chicks. Eggs are collected, graded and crated daily.",
  },
  {
    title: "Broilers and pullets",
    body: "Broilers are grown to market weight for homes and restaurants. Point-of-lay pullets go to farmers starting a flock.",
  },
  {
    title: "Cattle and fresh milk",
    body: "Our mixed herd grazes the ranch pasture. Milk is collected each morning and sold fresh.",
  },
  {
    title: "Records you can trust",
    body: "Mortality, feed, vaccinations and stock are recorded every day, so problems are caught early.",
  },
];

export default function LandingPage() {
  const year = new Date().getFullYear();

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <LandingHeader />

      <main id="main" className="flex-1">
        {/* Hero */}
        <section aria-labelledby="hero-title" className="border-b bg-card">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-primary">
                <MapPin className="size-4" aria-hidden />
                Kuje, Abuja (FCT)
              </p>
              <h1
                id="hero-title"
                className="mt-4 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl"
              >
                Fresh eggs, milk and poultry from our farm in Kuje
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Little Acres Ranch is a working livestock farm raising layers, broilers and cattle on the edge of
                Abuja. Order direct from the farm and we deliver to your door.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" render={<Link href="/order" />} nativeButton={false}>
                  <ShoppingBasket aria-hidden />
                  Order fresh produce
                </Button>
                <Button size="lg" variant="outline" render={<a href="#produce" />} nativeButton={false}>
                  See what we produce
                  <ArrowRight aria-hidden />
                </Button>
              </div>
              <ul className="mt-8 space-y-2.5">
                {PROMISES.map((p) => (
                  <li key={p.text} className="flex items-center gap-3 text-sm text-foreground">
                    <p.icon className="size-4 shrink-0 text-primary" aria-hidden />
                    {p.text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border shadow-sm lg:aspect-square">
                <Image
                  src="/green-field-farm.jpg"
                  alt="Open green pasture at Little Acres Ranch with a farm worker walking through the grass"
                  fill
                  priority
                  sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figure className="absolute -bottom-6 -left-4 hidden w-56 overflow-hidden rounded-xl border-4 border-card shadow-lg sm:block lg:-left-8 lg:w-64">
                <div className="relative aspect-[4/3]">
                  <Image
                    src="/logo-farm-building.jpg"
                    alt="Staff outside the Little Acres Ranch farm office"
                    fill
                    sizes="256px"
                    className="object-cover"
                  />
                </div>
              </figure>
            </div>
          </div>
        </section>

        <ProduceSection />

        {/* The farm */}
        <section id="farm" aria-labelledby="farm-title" className="scroll-mt-20 border-y bg-card py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
              <div>
                <p className="text-sm font-semibold text-primary">How we farm</p>
                <h2 id="farm-title" className="mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  A working farm, run by a local team
                </h2>
                <p className="mt-3 text-base text-muted-foreground sm:text-lg">
                  We keep poultry and cattle side by side on our land in Kuje. Our staff live and work in the
                  community, and every animal is checked daily.
                </p>
                <dl className="mt-8 grid gap-6 sm:grid-cols-2">
                  {PRACTICES.map((p) => (
                    <div key={p.title}>
                      <dt className="font-semibold text-foreground">{p.title}</dt>
                      <dd className="mt-1 text-sm text-muted-foreground">{p.body}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <figure className="col-span-2">
                  <div className="relative aspect-[3/2] overflow-hidden rounded-xl border">
                    <Image
                      src="/team-group-photo.jpg"
                      alt="The Little Acres Ranch team standing together outside the farm buildings"
                      fill
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-2 text-xs text-muted-foreground">The Little Acres team</figcaption>
                </figure>
                <figure>
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl border">
                    <Image
                      src="/cattle-brown-cow.jpg"
                      alt="A young brown calf in the ranch pen"
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-2 text-xs text-muted-foreground">Calves are raised on the farm</figcaption>
                </figure>
                <figure>
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl border">
                    <Image
                      src="/cattle-herd.jpg"
                      alt="Dairy and local breed cattle feeding in the pen"
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-2 text-xs text-muted-foreground">Our mixed dairy herd</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Visit and contact */}
        <section id="visit" aria-labelledby="visit-title" className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border lg:order-2">
              <Image
                src="/farm-tour-1.jpg"
                alt="A farm manager in rubber boots showing visitors around the cattle yard"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">Visit & contact</p>
              <h2 id="visit-title" className="mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Come and see the farm
              </h2>
              <p className="mt-3 text-base text-muted-foreground sm:text-lg">
                Buyers, farmers and partners are welcome on a guided tour. Call or email to arrange a visit, ask
                about bulk orders, or book point-of-lay pullets ahead of time.
              </p>
              <ContactDetails className="mt-6" />
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="cta-title" className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
            <div>
              <h2 id="cta-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Fresh from Kuje to your kitchen
              </h2>
              <p className="mt-2 text-primary-foreground/80">Place an order online and we&apos;ll call to confirm delivery.</p>
            </div>
            <Button
              size="lg"
              variant="secondary"
              render={<Link href="/order" />}
              nativeButton={false}
              className="md:shrink-0"
            >
              <ShoppingBasket aria-hidden />
              Order fresh produce
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="relative size-10 shrink-0">
                <Image src="/logo.png" alt="" fill sizes="40px" className="object-contain" />
              </span>
              <span className="text-base font-semibold text-foreground">Little Acres Ranch</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Eggs, milk, broilers and point-of-lay pullets from a working farm in Kuje, Abuja.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Contact</h2>
            <ContactDetails className="mt-2" compact />
          </div>
          <nav aria-label="Footer">
            <h2 className="text-sm font-semibold text-foreground">Links</h2>
            <ul className="mt-2 space-y-1">
              {[
                { href: "/order", label: "Order fresh produce" },
                { href: "#produce", label: "Our produce" },
                { href: "#visit", label: "Visit the farm" },
                { href: "/login", label: "Staff sign in" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="-mx-2 flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="border-t">
          <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
            © {year} Little Acres Ranch, Kuje, Abuja, Nigeria.
          </p>
        </div>
      </footer>
    </>
  );
}
