import type { StatementModel } from "./model";

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const naira = (v: number | null) => (v === null ? "" : (v / 100).toFixed(2));

/** CSV of the statement as shown: amounts as plain naira with 2 decimals, expanded account rows included. */
export function statementCsv(model: StatementModel, entityName: string, expanded: Set<string>): string {
  const lines: string[][] = [
    [entityName],
    [model.title],
    [model.wording.charAt(0).toUpperCase() + model.wording.slice(1)],
    ["All amounts in Nigerian Naira (NGN)"],
    [],
    ["Line item", ...model.columns.map((c) => `${c.top} ${c.bottom}`.trim())],
  ];
  for (const r of model.rows) {
    if (r.kind === "heading") {
      lines.push([r.label]);
      continue;
    }
    const label = r.kind === "line" && r.mark ? `${r.label} (${r.mark})` : r.label;
    lines.push([label, ...r.values.map(naira)]);
    if (r.kind === "line" && r.drill && expanded.has(r.id)) {
      for (const d of r.drill) lines.push([`    ${d.label}`, ...d.values.map(naira)]);
    }
  }
  if (model.footnotes.length) {
    lines.push([]);
    for (const f of model.footnotes) lines.push([f.mark ? `(${f.mark}) ${f.text}` : f.text]);
  }
  return lines.map((l) => l.map(cell).join(",")).join("\r\n");
}

export function downloadCsv(csv: string, filename: string) {
  // BOM so Excel opens ₦ and en dashes correctly.
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
