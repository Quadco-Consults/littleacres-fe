"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Field, Page, PageHeader } from "@/components/shared/Page";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateDB, useDB } from "@/lib/store";
import { signOut } from "@/lib/data/actions";
import { ROLE_LABELS, type Session } from "@/lib/data/types";
import { ACCOUNT_NAV, navGroupsFor } from "@/lib/nav";
import { formatDate, initials } from "@/lib/format";

function signedInLabel(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  const time = d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
  return `${formatDate(d)}, ${time}`;
}

function NameForm({ session }: { session: Session }) {
  const [name, setName] = useState(session.name);
  const [error, setError] = useState<string>();
  const dirty = name.trim() !== session.name;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim().replace(/\s+/g, " ");
        if (trimmed.length < 2) {
          setError("Enter at least 2 characters");
          return;
        }
        updateDB((db) => (db.session ? { ...db, session: { ...db.session, name: trimmed } } : db));
        toast.success("Display name updated");
      }}
    >
      <Field
        label="Display name"
        htmlFor="display-name"
        required
        error={error}
        hint="Shown in the top bar and on records you create."
      >
        <Input
          id="display-name"
          value={name}
          autoComplete="name"
          aria-invalid={!!error}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
          }}
        />
      </Field>
      <Field label="Email" htmlFor="email" hint="Used to sign in. Contact the farm owner to change it.">
        <Input id="email" type="email" value={session.email} readOnly disabled />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {dirty && (
          <Button type="button" variant="outline" onClick={() => setName(session.name)}>
            Discard
          </Button>
        )}
        <Button type="submit" disabled={!dirty}>
          Save name
        </Button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const session = useDB((db) => db.session);
  const router = useRouter();

  if (!session) return null; // The dashboard layout redirects to /login.

  const groups = navGroupsFor(session.role);
  const account = ACCOUNT_NAV.filter((n) => n.roles.includes(session.role));

  const handleSignOut = () => {
    signOut();
    toast.success("Signed out");
    router.replace("/login");
  };

  return (
    <Page className="max-w-4xl">
      <PageHeader
        title="Profile"
        description="Your account and what you can access."
        actions={
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        }
      />

      <section aria-labelledby="account-title" className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="flex items-center gap-4 border-b px-4 py-5 sm:px-6">
          <Avatar className="size-16">
            <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">
              {initials(session.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h2 id="account-title" className="truncate text-lg font-semibold text-foreground">
              {session.name}
            </h2>
            <p className="truncate text-sm text-muted-foreground">{session.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <ShieldCheck aria-hidden />
                {ROLE_LABELS[session.role]}
              </Badge>
              <span className="text-xs text-muted-foreground">Signed in {signedInLabel(session.signedInAt)}</span>
            </div>
          </div>
        </div>
        <div className="px-4 py-5 sm:px-6">
          {/* Remount when the saved name changes so the field resets to it. */}
          <NameForm key={session.name} session={session} />
        </div>
      </section>

      <section aria-labelledby="access-title" className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="flex items-start gap-3 border-b px-4 py-4 sm:px-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
            <UserRound className="size-5" aria-hidden />
          </span>
          <div>
            <h2 id="access-title" className="text-base font-semibold text-foreground">
              What a {ROLE_LABELS[session.role]} can access
            </h2>
            <p className="text-sm text-muted-foreground">Access is set by your role. Ask the farm owner to change it.</p>
          </div>
        </div>
        <div className="grid gap-5 px-4 py-5 sm:grid-cols-2 sm:px-6">
          {[...groups, ...(account.length ? [{ label: "Account", items: account }] : [])].map((g) => (
            <div key={g.label}>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h3>
              <ul className="mt-2 space-y-1">
                {g.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <item.icon className="size-4 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground">{item.name}</span>
                        <span className="block text-xs text-muted-foreground">{item.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </Page>
  );
}
