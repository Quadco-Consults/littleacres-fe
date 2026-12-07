"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { Page, PageHeader } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { BIO_GROUP_ACCOUNT, BIO_GROUP_LABELS, AGE_BUCKET_LABELS, type AgeBucket } from "@/lib/accounting/valuation";
import type { BioGroup } from "@/lib/accounting/types";
import { formatCurrency, formatDate, formatKobo, formatNumber } from "@/lib/format";
import { useDB } from "@/lib/store";

const SECTIONS = [
  { id: "entity", title: "Reporting entity" },
  { id: "basis", title: "Basis of preparation" },
  { id: "currency", title: "Functional and presentation currency" },
  { id: "period", title: "Reporting period and comparatives" },
  { id: "revenue", title: "Revenue (IFRS 15)" },
  { id: "bio", title: "Biological assets and agricultural produce (IAS 41)" },
  { id: "inventories", title: "Inventories (IAS 2)" },
  { id: "ppe", title: "Property, plant and equipment (IAS 16)" },
  { id: "fi", title: "Financial instruments (IFRS 9)" },
  { id: "leases", title: "Leases (IFRS 16)" },
  { id: "tax", title: "Taxation" },
  { id: "cash", title: "Cash and cash flows (IAS 7)" },
  { id: "judgements", title: "Critical judgements and estimates" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const monthName = (m: number) => new Date(2000, m - 1, 1).toLocaleString("en-GB", { month: "long" });
const lifeText = (months: number) =>
  months <= 0 ? "Not depreciated" : months % 12 === 0 ? `${months / 12} years` : `${formatNumber(months / 12, 1)} years (${months} months)`;

export default function PoliciesPage() {
  const farm = useDB((db) => db.settings);
  const ledger = useDB((db) => db.ledger);
  const s = ledger.accountingSettings;
  const accountName = useMemo(() => new Map(ledger.accounts.map((a) => [a.code, a.name])), [ledger.accounts]);

  const assets = useMemo(
    () => [...ledger.fixedAssets].filter((a) => !a.disposedOn).sort((a, b) => a.assetAccount.localeCompare(b.assetAccount) || a.name.localeCompare(b.name)),
    [ledger.fixedAssets]
  );
  const groups = Object.keys(BIO_GROUP_LABELS) as BioGroup[];
  const buckets = Object.keys(AGE_BUCKET_LABELS) as AgeBucket[];
  const fyStart = monthName(s.fiscalYearStartMonth);
  const fyEnd = monthName(((s.fiscalYearStartMonth + 10) % 12) + 1);

  return (
    <Page>
      <PageHeader
        title="Accounting policies"
        description="Basis of preparation and significant accounting policies (IAS 1.117), generated from the live accounting settings."
        back={{ href: "/accounting/statements", label: "Financial statements" }}
        actions={
          <Button onClick={() => window.print()} className="print:hidden">
            <Printer aria-hidden />
            Print
          </Button>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Contents" className="hidden lg:block print:hidden">
          <div className="sticky top-24 rounded-xl border bg-card p-3">
            <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Contents</p>
            <ol className="space-y-0.5 text-sm">
              {SECTIONS.map((sec, i) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="flex gap-2 rounded-md px-2 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="tabular w-5 shrink-0 text-right">{i + 1}.</span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <article className="max-w-3xl min-w-0 rounded-xl border bg-card px-4 py-6 text-sm leading-relaxed text-foreground shadow-xs sm:px-8 sm:py-8 sm:text-[0.95rem] print:max-w-none print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none">
          <header className="mb-6 border-b pb-4 print:border-black">
            <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase print:text-black">{farm.farmName}</p>
            <h2 className="mt-1 text-xl font-semibold sm:text-2xl">Basis of preparation and significant accounting policies</h2>
            <p className="mt-1 text-xs text-muted-foreground print:text-black">
              Notes to the financial statements · Prepared {formatDate(new Date())}
            </p>
          </header>

          <details className="mb-6 rounded-lg border lg:hidden print:hidden">
            <summary className="flex min-h-11 cursor-pointer items-center px-3 font-medium">Contents</summary>
            <ol className="space-y-0.5 border-t px-3 py-2">
              {SECTIONS.map((sec, i) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground">
                    <span className="tabular w-5 text-right">{i + 1}.</span>
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          <div className="space-y-8">
            <Section id="entity">
              <p>
                {farm.farmName} (&ldquo;the farm&rdquo;) is a mixed livestock farm{farm.farmAddress ? ` located at ${farm.farmAddress}` : " in Kuje, Abuja"},
                Nigeria. Its principal activities are commercial egg production from laying flocks, the rearing and sale of broilers, dairy and beef
                cattle, and small ruminants.
              </p>
            </Section>

            <Section id="basis">
              <h4 className="font-semibold">Statement of compliance</h4>
              <p>
                The accounting system is designed to produce financial statements in accordance with IFRS Accounting Standards as issued by the
                International Accounting Standards Board (IASB) and adopted in Nigeria by the Financial Reporting Council of Nigeria (FRCN) under the
                Financial Reporting Council of Nigeria Act.
              </p>
              <p>
                Small and medium-sized entities in Nigeria may be permitted to apply the <em>IFRS for SMEs</em> Accounting Standard instead. Where the
                farm elects to do so, the preparer should assess the differences — most notably, Section 34 <em>Agriculture</em> requires the
                fair value model only where fair value is readily determinable without undue cost or effort (otherwise cost less depreciation and
                impairment), and Section 23 and Section 11 simplify revenue and financial-instrument requirements. The measurements in this system
                are those required by full IFRS.
              </p>
              <h4 className="font-semibold">Going concern</h4>
              <p>
                The financial statements are prepared on a going concern basis. Management has assessed the farm&rsquo;s ability to continue in
                operation for at least twelve months from the reporting date, considering cash flows from egg and livestock sales, the borrowing
                facilities in place and flock replacement plans, and has no material uncertainty to disclose.
              </p>
              <h4 className="font-semibold">Basis of measurement</h4>
              <p>
                The financial statements are prepared on the historical cost basis, except for biological assets, which are measured at fair value
                less costs to sell (note {num("bio")}). They are prepared on the accrual basis of accounting.
              </p>
            </Section>

            <Section id="currency">
              <p>
                The functional and presentation currency is the Nigerian Naira (₦, NGN), the currency of the primary economic environment in which
                the farm operates. Amounts are presented in naira and kobo. The ledger stores every amount as an integer number of kobo, so totals
                are exact. The farm has no foreign-currency transactions; any that arise would be translated at the spot rate on the transaction
                date (IAS 21).
              </p>
            </Section>

            <Section id="period">
              <p>
                The financial year runs from 1 {fyStart} to the last day of {fyEnd}. The general ledger begins with opening balances at{" "}
                {formatDate(s.ledgerStartDate)}. Comparative information is presented for the preceding period (IAS 1.38); for the statement of
                financial position the comparative is the position at the end of the preceding period.
              </p>
              <p>
                {s.lockedThrough
                  ? `Periods up to and including ${formatDate(s.lockedThrough)} are locked: no journal can be posted, changed or reversed with a date on or before it.`
                  : "No accounting period has been locked yet. Once a period is reviewed it should be locked so that reported figures cannot change."}{" "}
                Journals are never edited or deleted; corrections are made by reversal and repost so that the audit trail is complete.
              </p>
            </Section>

            <Section id="revenue">
              <p>
                Revenue is recognised under IFRS 15 when control of the goods passes to the customer, which is on delivery or collection at the
                farm gate. The farm&rsquo;s performance obligations are the delivery of:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>table eggs (by the crate);</li>
                <li>live birds — spent layers and broilers;</li>
                <li>milk and dairy produce; and</li>
                <li>cattle, goats and sheep sold as livestock.</li>
              </ul>
              <p>
                Revenue is measured at the transaction price agreed with the customer, net of discounts. Delivery charges billed with an order are
                part of the same performance obligation and are recognised on delivery. Credit sales are recognised as trade receivables; the
                farm&rsquo;s default credit period is {farm.paymentTermsDays} days, so no significant financing component exists.
              </p>
              <p>
                Payments received from customers before delivery (order deposits and prepayments) are recognised as{" "}
                <strong>contract liabilities</strong> and transferred to revenue when the order is delivered.
              </p>
              <p>
                Unprocessed farm produce — eggs, live birds and raw milk — is exempt from value added tax in Nigeria, so revenue carries no output
                VAT.
              </p>
            </Section>

            <Section id="bio">
              <h4 className="font-semibold">Recognition and groups</h4>
              <p>
                Living animals are biological assets. They are recognised when the farm controls them as a result of past events, future economic
                benefits are probable and fair value can be measured reliably (IAS 41.10). They are grouped as follows:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>Bearer-type and long-lived animals (non-current)</strong> — laying flocks in lay, mature and young cattle, goats and sheep.
                  Laying hens are held to produce eggs over more than twelve months. (Livestock are animals, so the IAS 16 bearer-plant exception
                  does not apply.)
                </li>
                <li>
                  <strong>Consumable animals (current)</strong> — broilers grown for meat and pullets in rearing before point of lay, which is
                  reached at {farm.layerMaturityWeeks} weeks.
                </li>
              </ul>
              <h4 className="font-semibold">Measurement</h4>
              <p>
                Biological assets are measured on initial recognition and at each reporting date at <strong>fair value less costs to sell</strong>{" "}
                (IAS 41.12). Fair value per head is based on prices observed in local livestock markets for animals of similar age and condition —
                Level 2 inputs in the IFRS 13 fair value hierarchy. Costs to sell (transport to market, levies and agents&rsquo; commission) are
                estimated at <strong>{s.costToSellPercent}%</strong> of fair value. The values currently applied are:
              </p>
              <div className="overflow-x-auto rounded-lg border print:border-black">
                <table className="w-full min-w-[30rem] text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground print:bg-white print:text-black">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left font-medium">Group</th>
                      <th scope="col" className="px-3 py-2 text-left font-medium">Presented in</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Fair value / head</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Less costs to sell</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((g) => {
                      const fv = s.fairValues[g] ?? 0;
                      return (
                        <tr key={g} className="border-t">
                          <th scope="row" className="px-3 py-2 text-left font-normal">{BIO_GROUP_LABELS[g]}</th>
                          <td className="px-3 py-2 text-muted-foreground print:text-black">
                            <Link href={`/accounting/accounts/${BIO_GROUP_ACCOUNT[g]}`} className="underline-offset-4 hover:text-primary hover:underline">
                              {BIO_GROUP_ACCOUNT[g]}
                            </Link>
                          </td>
                          <td className="tabular px-3 py-2 text-right">{formatCurrency(fv)}</td>
                          <td className="tabular px-3 py-2 text-right">{formatCurrency(fv * (1 - s.costToSellPercent / 100), 2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p>
                Head counts come from the batch and livestock registers on the valuation date. Gains and losses arising on initial recognition and
                from changes in fair value less costs to sell — including growth, births, ageing into lay, mortality and price movements — are
                recognised in profit or loss in the period in which they arise (IAS 41.26) and are presented as a separate line in the statement of
                profit or loss. Feed, veterinary and labour costs of maintaining the animals are expensed as incurred.
              </p>
              <h4 className="font-semibold">Agricultural produce</h4>
              <p>
                Eggs and milk are agricultural produce and should be measured at fair value less costs to sell at the point of harvest (IAS 41.13),
                becoming inventory at that amount. Eggs are sold within days of lay and milk within a day of collection, so produce on hand at any
                reporting date is small and its fair value is close to its selling price. Management has judged that recognising a separate
                harvest-date measurement would not have a material effect, and produce is therefore recognised when sold, with revenue measured at the
                selling price. This judgement is reviewed if unsold egg stocks become significant.
              </p>
              <p className="text-muted-foreground print:text-black">
                Fair values and costs to sell are maintained in the accounting settings and applied by the period-end fair value run on the{" "}
                <Link href="/accounting" className="font-medium text-primary underline-offset-4 hover:underline">
                  accounting overview
                </Link>
                .
              </p>
            </Section>

            <Section id="inventories">
              <p>
                Inventories — feed, veterinary supplies, packaging and other farm supplies — are measured at the lower of cost and net realisable
                value (IAS 2.9). Cost comprises the purchase price and costs of bringing the items to the farm, net of recoverable VAT. Items are
                costed at their recorded unit cost (the latest purchase price), which approximates weighted-average cost because stock turns over
                within weeks.
              </p>
              <p>
                Feed and medicine are expensed to cost of sales as they are used, from the daily log and usage records. Physical stock counts are
                reconciled to the ledger; differences are recognised as inventory shrinkage, and stock found without a purchase record is credited to
                &ldquo;goods received not invoiced&rdquo; until the supplier invoice is matched.
              </p>
            </Section>

            <Section id="ppe">
              <p>
                Property, plant and equipment is stated at cost less accumulated depreciation and any impairment losses (IAS 16 cost model). Cost
                includes the purchase price and directly attributable costs of bringing the asset to working condition. Land is not depreciated.
              </p>
              <p>
                Depreciation is charged on a <strong>straight-line basis</strong> to write off cost less residual value over the estimated useful
                life, starting in the month after acquisition and ceasing on disposal. Useful lives, residual values and the method are reviewed at
                each year end (IAS 16.51). New equipment bought through procurement is added to the register with a default useful life of{" "}
                {lifeText(s.defaultEquipmentLifeMonths)}.
              </p>
              {assets.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border print:border-black">
                  <table className="w-full min-w-[32rem] text-sm">
                    <thead className="bg-muted/40 text-xs text-muted-foreground print:bg-white print:text-black">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-left font-medium">Asset</th>
                        <th scope="col" className="px-3 py-2 text-left font-medium">Class</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Useful life</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Residual value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assets.map((a) => (
                        <tr key={a.id} className="border-t">
                          <th scope="row" className="px-3 py-2 text-left font-normal">{a.name}</th>
                          <td className="px-3 py-2 text-muted-foreground print:text-black">{accountName.get(a.assetAccount) ?? a.assetAccount}</td>
                          <td className="tabular px-3 py-2 text-right whitespace-nowrap">{lifeText(a.usefulLifeMonths)}</td>
                          <td className="tabular px-3 py-2 text-right whitespace-nowrap">{formatKobo(a.residualValue, { decimals: 0, dashZero: true })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted-foreground">The fixed-asset register is empty.</p>
              )}
              <p className="text-muted-foreground print:text-black">
                See the{" "}
                <Link href="/accounting/assets" className="font-medium text-primary underline-offset-4 hover:underline">
                  fixed-asset register
                </Link>{" "}
                for cost, accumulated depreciation and carrying amounts.
              </p>
            </Section>

            <Section id="fi">
              <p>
                Trade receivables are financial assets measured at amortised cost (IFRS 9). Because they have no significant financing component,
                the farm applies the <strong>simplified approach</strong> and recognises a loss allowance equal to lifetime expected credit losses
                (IFRS 9.5.5.15). Expected losses are estimated with a provision matrix based on the age of each unpaid balance, the farm&rsquo;s
                collection history with market traders and institutional buyers, and current economic conditions. The rates applied are:
              </p>
              <div className="overflow-x-auto rounded-lg border print:border-black">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground print:bg-white print:text-black">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left font-medium">Days past invoice</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Expected loss rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buckets.map((b) => (
                      <tr key={b} className="border-t">
                        <th scope="row" className="px-3 py-2 text-left font-normal">{AGE_BUCKET_LABELS[b]}</th>
                        <td className="tabular px-3 py-2 text-right">{formatNumber(s.eclRates[b], 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Movements in the allowance are recognised in profit or loss as &ldquo;impairment loss on trade receivables&rdquo;. Balances are
                written off when there is no reasonable expectation of recovery. Cash, bank balances, trade payables and borrowings are measured at
                amortised cost; interest on borrowings is recognised as a finance cost.{" "}
                <Link href="/accounting/receivables" className="font-medium text-primary underline-offset-4 hover:underline">
                  Receivables ageing
                </Link>
                .
              </p>
            </Section>

            <Section id="leases">
              <p>
                The farm currently has no lease arrangements: the land and buildings it uses are owned. Should the farm lease land, equipment or
                vehicles, a right-of-use asset and lease liability would be recognised under IFRS 16, except for short-term leases (12 months or
                less) and leases of low-value assets, which would be expensed on a straight-line basis.
              </p>
            </Section>

            <Section id="tax">
              <p>
                <strong>Income tax.</strong> Income tax expense comprises current tax and deferred tax (IAS 12) and is recognised in profit or loss.
                Current tax is based on taxable profit under the Companies Income Tax rules, taking account of incentives available to agricultural
                enterprises. Deferred tax is recognised on temporary differences, including those arising from fair value gains on biological
                assets and differences between accounting depreciation and capital allowances, when material. Tax charges are posted by manual
                journal once computed.
              </p>
              <p>
                <strong>Value added tax.</strong> The farm&rsquo;s produce is VAT-exempt.{" "}
                {s.vatRegistered
                  ? `The farm is registered for VAT, so input VAT on purchases at ${s.vatRatePercent}% is recorded as recoverable where permitted rather than as part of cost.`
                  : "The farm is not VAT-registered, so VAT paid on purchases is not recoverable and is included in the cost of the items purchased."}
              </p>
              <p>
                <strong>Payroll taxes.</strong> PAYE, pension and withholding tax deducted are liabilities until remitted.
              </p>
            </Section>

            <Section id="cash">
              <p>
                Cash and cash equivalents comprise cash on hand, the bank current account and POS and mobile-money balances awaiting settlement.
                The statement of cash flows is prepared using the <strong>direct method</strong> (IAS 7.18(a)), presenting gross cash receipts
                and payments by activity. Interest paid is classified as a financing activity and purchases of breeding livestock and laying
                flocks as investing activities.
              </p>
            </Section>

            <Section id="judgements">
              <p>In applying these policies management makes judgements and estimates that affect the amounts reported. The most significant are:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Fair value of biological assets (estimate).</strong> Fair value per head and the {s.costToSellPercent}% costs to sell are
                  estimated from local market prices, which can move sharply with feed prices, seasons and disease outbreaks. A 10% change in fair
                  values per head would change the carrying amount of biological assets, and profit, by about 10% of that carrying amount.
                </li>
                <li>
                  <strong>Classification of biological assets (judgement).</strong> Point of lay at {farm.layerMaturityWeeks} weeks and the
                  24-month threshold for mature cattle determine the group, fair value and current/non-current presentation of each animal.
                </li>
                <li>
                  <strong>Agricultural produce (judgement).</strong> Eggs and milk are measured at sale rather than at harvest because unsold produce
                  at period end is not material (note {num("bio")}).
                </li>
                <li>
                  <strong>Useful lives of property, plant and equipment (estimate).</strong> Lives reflect expected physical wear in farm conditions
                  and are reviewed annually.
                </li>
                <li>
                  <strong>Expected credit losses (estimate).</strong> Loss rates per ageing bucket ({buckets.map((b) => `${s.eclRates[b]}%`).join(", ")})
                  reflect collection experience and forward-looking conditions.
                </li>
                <li>
                  <strong>Inventory quantities (estimate).</strong> Feed consumption is recorded from the daily log in bags; periodic counts true up
                  the ledger to physical stock.
                </li>
              </ul>
            </Section>
          </div>

          <footer className="mt-10 flex flex-col gap-3 border-t pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between print:hidden">
            <p>These notes update automatically when accounting settings or the fixed-asset register change.</p>
            <Link href="/accounting/statements" className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline md:min-h-9">
              Financial statements
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </footer>
        </article>
      </div>
    </Page>
  );
}

function num(id: SectionId) {
  return SECTIONS.findIndex((s) => s.id === id) + 1;
}

function Section({ id, children }: { id: SectionId; children: React.ReactNode }) {
  const title = SECTIONS.find((s) => s.id === id)!.title;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 space-y-3 break-inside-avoid-page">
      <h3 id={`${id}-title`} className="text-base font-semibold sm:text-lg">
        <span className="tabular mr-2 text-muted-foreground print:text-black">{num(id)}.</span>
        {title}
      </h3>
      {children}
    </section>
  );
}
