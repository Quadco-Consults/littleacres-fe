"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/shared/Page";
import { useDB } from "@/lib/store";
import { CLASS_LABELS, LINE_LABELS } from "@/lib/accounting/chartOfAccounts";
import { saveAccount } from "@/lib/accounting/actions";
import type { Account, AccountClass, CashFlowClass, StatementLine } from "@/lib/accounting/types";

/** Statement lines that make sense for each account class. */
export const LINES_BY_CLASS: Record<AccountClass, StatementLine[]> = {
  ASSET: ["PPE", "BIO_NON_CURRENT", "BIO_CURRENT", "INVENTORIES", "RECEIVABLES", "OTHER_CURRENT_ASSETS", "CASH"],
  LIABILITY: ["BORROWINGS_NON_CURRENT", "PAYABLES", "TAX_LIABILITIES", "CONTRACT_LIABILITIES", "BORROWINGS_CURRENT"],
  EQUITY: ["SHARE_CAPITAL", "RETAINED_EARNINGS", "OTHER_RESERVES"],
  INCOME: ["REVENUE", "FV_BIO", "OTHER_INCOME"],
  EXPENSE: ["COST_OF_SALES", "OPERATING_EXPENSES", "IMPAIRMENT", "FINANCE_COSTS", "INCOME_TAX"],
};

export const CASH_FLOW_CLASS_LABELS: Record<CashFlowClass, string> = {
  CASH: "Cash and cash equivalents",
  OPERATING: "Operating activities",
  INVESTING: "Investing activities",
  FINANCING: "Financing activities",
};

const CLASSES: AccountClass[] = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];
const DEFAULT_LINE: Record<AccountClass, StatementLine> = {
  ASSET: "OTHER_CURRENT_ASSETS",
  LIABILITY: "PAYABLES",
  EQUITY: "OTHER_RESERVES",
  INCOME: "OTHER_INCOME",
  EXPENSE: "OPERATING_EXPENSES",
};

interface FormState {
  code: string;
  name: string;
  cls: AccountClass;
  line: StatementLine;
  cashFlow: CashFlowClass;
  description: string;
  active: boolean;
}

const toForm = (a?: Account): FormState => ({
  code: a?.code ?? "",
  name: a?.name ?? "",
  cls: a?.class ?? "EXPENSE",
  line: a?.line ?? "OPERATING_EXPENSES",
  cashFlow: a?.cashFlow ?? "OPERATING",
  description: a?.description ?? "",
  active: a?.active ?? true,
});

/** Add or edit a ledger account. Mount with a fresh `key` each time it opens. */
export function AccountFormDialog({
  open,
  onOpenChange,
  account,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit mode */
  account?: Account;
}) {
  const accounts = useDB((d) => d.ledger.accounts);
  const journals = useDB((d) => d.ledger.journals);
  const editing = !!account;
  const [form, setForm] = useState<FormState>(() => toForm(account));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const hasPostings = editing && journals.some((j) => j.lines.some((l) => l.account === account.code));

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const setClass = (cls: AccountClass) =>
    setForm((f) => ({
      ...f,
      cls,
      line: LINES_BY_CLASS[cls].includes(f.line) ? f.line : DEFAULT_LINE[cls],
      cashFlow: cls === "EQUITY" ? "FINANCING" : f.cashFlow,
    }));

  const validate = () => {
    const e: typeof errors = {};
    if (!/^\d{4}$/.test(form.code)) e.code = "Use a 4-digit code, e.g. 6150.";
    else if (!editing && accounts.some((a) => a.code === form.code)) e.code = `Code ${form.code} is already used.`;
    else if (!editing && form.code[0] !== String(CLASSES.indexOf(form.cls) + 1) && !(form.cls === "EXPENSE" && "5678".includes(form.code[0]!)))
      e.code = `${CLASS_LABELS[form.cls]} codes start with ${form.cls === "EXPENSE" ? "5–8" : CLASSES.indexOf(form.cls) + 1}.`;
    if (!form.name.trim()) e.name = "Enter the account name.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const next: Account = {
      ...(account ?? {}),
      code: form.code,
      name: form.name.trim(),
      class: form.cls,
      line: form.line,
      cashFlow: form.cashFlow,
      description: form.description.trim() || undefined,
      active: form.active,
    };
    try {
      saveAccount(next, !editing);
      toast.success(editing ? `${next.code} ${next.name} updated` : `Account ${next.code} added`);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn’t save the account.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${account.code} ${account.name}` : "New account"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Rename the account or change where it appears in the financial statements."
              : "Add a ledger account. The statement line decides where its balance is presented under IFRS."}
          </DialogDescription>
        </DialogHeader>

        <form
          id="account-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label="Code" htmlFor="acc-code" required error={errors.code} hint={editing ? "Codes can’t change once created." : "4 digits"}>
            <Input
              id="acc-code"
              inputMode="numeric"
              maxLength={4}
              disabled={editing}
              value={form.code}
              onChange={(e) => set("code", e.target.value.replace(/\D/g, ""))}
              aria-invalid={!!errors.code}
              className="tabular"
            />
          </Field>
          <Field label="Name" htmlFor="acc-name" required error={errors.name}>
            <Input id="acc-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Security services" aria-invalid={!!errors.name} />
          </Field>
          <Field label="Class" required hint={hasPostings ? "This account has postings, so its class can’t change." : undefined}>
            <Select value={form.cls} onValueChange={(v) => v && setClass(v as AccountClass)} disabled={hasPostings || account?.system}>
              <SelectTrigger aria-label="Class">
                <SelectValue>{CLASS_LABELS[form.cls]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CLASSES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CLASS_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Statement line" required>
            <Select value={form.line} onValueChange={(v) => v && set("line", v as StatementLine)}>
              <SelectTrigger aria-label="Statement line">
                <SelectValue>{LINE_LABELS[form.line]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {LINES_BY_CLASS[form.cls].map((l) => (
                  <SelectItem key={l} value={l}>
                    {LINE_LABELS[l]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Cash-flow classification" required hint="Used by the statement of cash flows (IAS 7).">
            <Select value={form.cashFlow} onValueChange={(v) => v && set("cashFlow", v as CashFlowClass)}>
              <SelectTrigger aria-label="Cash-flow classification">
                <SelectValue>{CASH_FLOW_CLASS_LABELS[form.cashFlow]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CASH_FLOW_CLASS_LABELS) as CashFlowClass[]).map((c) => (
                  <SelectItem key={c} value={c}>
                    {CASH_FLOW_CLASS_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label="Active"
            hint={
              account?.system
                ? "System account — automatic posting uses it, so it can’t be deactivated."
                : "Inactive accounts keep their history but can’t take new manual postings."
            }
          >
            <label className="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
              <Switch checked={form.active} disabled={account?.system} onCheckedChange={(v) => set("active", v)} />
              {form.active ? "Active" : "Inactive"}
            </label>
          </Field>
          <Field label="Description" htmlFor="acc-desc" className="sm:col-span-2">
            <Textarea id="acc-desc" rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What should be posted here?" />
          </Field>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="account-form">
            {editing ? "Save changes" : "Add account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
