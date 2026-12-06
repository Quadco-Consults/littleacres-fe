"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Bird, Calculator, Crown, Eye, EyeOff, Loader2, Stethoscope, Tractor, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Page";
import { cn } from "@/lib/utils";
import { useDB, useHydrated } from "@/lib/store";
import { signIn } from "@/lib/data/actions";
import { ROLE_LABELS, type Role } from "@/lib/data/types";

const DEMO_USERS: { role: Role; name: string; email: string; icon: LucideIcon; blurb: string }[] = [
  { role: "OWNER", name: "Aisha Bello", email: "owner@littleacres.farm", icon: Crown, blurb: "Everything, incl. finance" },
  { role: "MANAGER", name: "Chinedu Okafor", email: "manager@littleacres.farm", icon: Tractor, blurb: "Operations & reports" },
  { role: "FIELD_WORKER", name: "Musa Abdullahi", email: "field@littleacres.farm", icon: Bird, blurb: "Daily log & stock" },
  { role: "VET", name: "Dr. Ibrahim Yusuf", email: "vet@littleacres.farm", icon: Stethoscope, blurb: "Health & vaccines" },
  { role: "ACCOUNTANT", name: "Funmi Adeyemi", email: "accounts@littleacres.farm", icon: Calculator, blurb: "Sales & finance" },
];

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address").email("That doesn’t look like an email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  const hydrated = useHydrated();
  const session = useDB((d) => d.session);
  const [role, setRole] = useState<Role>("OWNER");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    if (hydrated && session) router.replace(destination);
  }, [hydrated, session, router, destination]);

  const pickDemo = (u: (typeof DEMO_USERS)[number]) => {
    setRole(u.role);
    setValue("email", u.email, { shouldValidate: true });
    setValue("password", "demo1234", { shouldValidate: true });
    setFocus("password");
  };

  const onSubmit = async (values: FormValues) => {
    await new Promise((r) => setTimeout(r, 350));
    const demo = DEMO_USERS.find((u) => u.email === values.email.toLowerCase());
    const name =
      demo?.name ??
      values.email
        .split("@")[0]!
        .split(/[._-]/)
        .filter(Boolean)
        .map((p) => p[0]!.toUpperCase() + p.slice(1))
        .join(" ");
    const s = signIn({ name, email: values.email, role: demo?.role ?? role });
    toast.success(`Welcome, ${s.name.split(" ")[0]}`, { description: `Signed in as ${ROLE_LABELS[s.role]}` });
    router.replace(destination);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">Sign in as</legend>
        <p className="text-xs text-muted-foreground">Demo accounts — pick a role to see what each team member can access.</p>
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
          {DEMO_USERS.map((u) => {
            const active = role === u.role;
            return (
              <button
                key={u.role}
                type="button"
                onClick={() => pickDemo(u)}
                aria-pressed={active}
                className={cn(
                  "flex min-h-[4.25rem] flex-col items-start gap-1 rounded-lg border bg-card p-2.5 text-left transition-all",
                  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active ? "border-primary bg-secondary ring-1 ring-primary" : "hover:border-primary/40 hover:bg-muted/50"
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <u.icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} aria-hidden />
                  {ROLE_LABELS[u.role]}
                </span>
                <span className="text-xs leading-tight text-muted-foreground">{u.blurb}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="you@littleacres.farm"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </Field>

      <Field label="Password" htmlFor="password" error={errors.password?.message} hint="Demo mode: any password of 6+ characters works.">
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="pr-12"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh">
      <div className="relative hidden w-1/2 lg:block">
        <Image src="/cattle-herd.jpg" alt="Cattle grazing at Little Acres Ranch" fill sizes="50vw" className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/70 to-sidebar/30" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <div className="relative mb-6 size-20 overflow-hidden rounded-full bg-white">
            <Image src="/logo.png" alt="" fill sizes="80px" className="object-contain" />
          </div>
          <h1 className="text-4xl font-semibold">Little Acres Ranch</h1>
          <p className="mt-3 max-w-md text-lg text-white/80">
            One logbook for the whole farm — birds, cattle, stores and sales, from Kuje to your phone.
          </p>
        </div>
      </div>

      <div className="flex w-full items-center justify-center px-5 py-10 sm:px-10 lg:w-1/2">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-6">
            <Link
              href="/"
              className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden /> Back to website
            </Link>
            <div className="flex items-center gap-3 lg:hidden">
              <div className="relative size-12 overflow-hidden rounded-full bg-white ring-1 ring-border">
                <Image src="/logo.png" alt="" fill sizes="48px" className="object-contain" />
              </div>
              <p className="text-lg font-semibold">Little Acres Ranch</p>
            </div>
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">Staff sign in</h2>
              <p className="mt-1 text-muted-foreground">Welcome back. Sign in to record today’s work.</p>
            </div>
          </div>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
