"use client";

import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SettingsSectionProps {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  /** Omit for read-only sections (no footer). */
  onSave?: () => void;
  onDiscard?: () => void;
  dirty?: boolean;
  saveLabel?: string;
  className?: string;
}

/** One settings card. Each section saves on its own so a long form never loses work. */
export function SettingsSection({
  id,
  icon: Icon,
  title,
  description,
  children,
  onSave,
  onDiscard,
  dirty = false,
  saveLabel = "Save changes",
  className,
}: SettingsSectionProps) {
  const headingId = `${id}-title`;
  const body = (
    <>
      <div className="flex items-start gap-3 border-b px-4 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold text-foreground">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="space-y-4 px-4 py-5 sm:px-6">{children}</div>
      {onSave && (
        <div className="flex flex-col-reverse gap-2 border-t bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          {dirty && (
            <p className="text-center text-xs text-muted-foreground sm:mr-auto sm:text-left" role="status">
              Unsaved changes
            </p>
          )}
          {onDiscard && dirty && (
            <Button type="button" variant="outline" onClick={onDiscard}>
              Discard
            </Button>
          )}
          <Button type="submit" disabled={!dirty}>
            {saveLabel}
          </Button>
        </div>
      )}
    </>
  );

  const cls = cn("scroll-mt-24 overflow-hidden rounded-xl border bg-card shadow-xs", className);

  return onSave ? (
    <form
      id={id}
      aria-labelledby={headingId}
      className={cls}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      {body}
    </form>
  ) : (
    <section id={id} aria-labelledby={headingId} className={cls}>
      {body}
    </section>
  );
}

/** Parse a numeric text field. Returns either a value or an error message. */
export function parseNumber(
  raw: string,
  { min, max, integer = false, label }: { min?: number; max?: number; integer?: boolean; label: string }
): { value: number; error?: undefined } | { value?: undefined; error: string } {
  if (raw.trim() === "") return { error: `Enter ${label.toLowerCase()}` };
  const value = Number(raw);
  if (!Number.isFinite(value)) return { error: "Enter a number" };
  if (integer && !Number.isInteger(value)) return { error: "Enter a whole number" };
  if (min !== undefined && value < min) return { error: `Must be at least ${min}` };
  if (max !== undefined && value > max) return { error: `Must be ${max} or less` };
  return { value };
}
