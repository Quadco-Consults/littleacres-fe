"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface OptionSelectProps<T extends string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  /** value → label, in display order. */
  options: Record<T, string>;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}

/** Select over a fixed label map; shows the label (not the raw value) in the trigger. */
export function OptionSelect<T extends string>({
  id,
  value,
  onChange,
  options,
  placeholder,
  className,
  "aria-label": ariaLabel,
}: OptionSelectProps<T>) {
  return (
    <Select items={options} value={value} onValueChange={(v) => v !== null && onChange(v as T)}>
      <SelectTrigger id={id} className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(options) as T[]).map((key) => (
          <SelectItem key={key} value={key}>
            {options[key]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
