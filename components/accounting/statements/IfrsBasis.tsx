import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";

/** Compact disclosure of the measurement bases behind the statements. */
export function IfrsBasis() {
  return (
    <details className="group rounded-lg border bg-card text-sm print:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 font-medium text-foreground select-none md:min-h-9 [&::-webkit-details-marker]:hidden">
        <Info className="size-4 text-info" aria-hidden />
        IFRS basis
        <span className="ml-auto text-xs text-muted-foreground group-open:hidden">Show</span>
        <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">Hide</span>
      </summary>
      <div className="space-y-2 border-t px-3 py-3 text-muted-foreground">
        <ul className="list-disc space-y-1 pl-5">
          <li>Full IFRS Accounting Standards as issued by the IASB and adopted by the FRCN; accrual basis, going concern.</li>
          <li>Historical cost, except biological assets at fair value less costs to sell (IAS 41).</li>
          <li>Revenue on delivery when control passes (IFRS 15); customer prepayments are contract liabilities.</li>
          <li>Inventories at the lower of cost and net realisable value (IAS 2).</li>
          <li>Property, plant and equipment at cost less straight-line depreciation (IAS 16).</li>
          <li>Trade receivables net of lifetime expected credit losses — simplified approach (IFRS 9).</li>
          <li>Cash flows by the direct method (IAS 7). Functional and presentation currency: Naira.</li>
        </ul>
        <Link
          href="/accounting/policies"
          className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline md:min-h-9"
        >
          Read the accounting policies
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </details>
  );
}
