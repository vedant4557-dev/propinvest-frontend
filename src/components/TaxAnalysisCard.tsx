"use client";

import type { TaxAnalysis } from "@/types/investment";
import { formatINR, formatPercent } from "@/lib/format";

interface TaxRowProps {
  label: string;
  value: string;
  sub?: string;
  tone?: "positive" | "negative" | "neutral" | "highlight";
}

function TaxRow({ label, value, sub, tone = "neutral" }: TaxRowProps) {
  const toneClass = {
    positive:  "text-emerald-700 dark:text-emerald-400",
    negative:  "text-rose-700 dark:text-rose-400",
    neutral:   "text-slate-800 dark:text-slate-200",
    highlight: "text-primary-700 dark:text-primary-400",
  }[tone];

  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
        {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{sub}</p>}
      </div>
      <p className={`text-sm font-bold tabular-nums shrink-0 ${toneClass}`}>{value}</p>
    </div>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
  accent?: string;
}

function Section({ title, children, accent = "border-slate-300 dark:border-slate-600" }: SectionProps) {
  return (
    <div className={`rounded-lg border-l-4 ${accent} bg-slate-50 dark:bg-slate-700/40 px-4 py-3 mb-3`}>
      <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">{title}</p>
      {children}
    </div>
  );
}

export function TaxAnalysisCard({ data }: { data: TaxAnalysis }) {
  const hasTaxSaving = data.tax_saving_potential > 0;
  const bestExemption = Math.max(
    data.section_54_exemption,
    data.section_54ec_exemption,
    data.section_54f_exemption,
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">India Tax Analysis</h3>
          <p className="text-xs text-slate-400 mt-0.5">Budget 2024 · CA-grade accuracy</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Post-Tax IRR</p>
          <p className="text-xl font-bold text-primary-600 dark:text-primary-400">
            {formatPercent(data.post_tax_irr)}
          </p>
        </div>
      </div>

      <div className="p-5 space-y-3">

        {/* Acquisition taxes */}
        <Section title="Acquisition Costs" accent="border-amber-400">
          <TaxRow label="Stamp Duty" value={formatINR(data.stamp_duty_paid)} tone="negative" />
          <TaxRow label="Registration Cost" value={formatINR(data.registration_cost_paid)} tone="negative" />
          <TaxRow label="Total One-Time Tax" value={formatINR(data.total_acquisition_tax)} tone="negative"
            sub="Paid at purchase — not recoverable" />
        </Section>

        {/* Annual tax position */}
        <Section title="Annual Tax Position" accent="border-blue-400">
          <TaxRow
            label="Section 24(b) Interest Deduction"
            value={`+${formatINR(data.tax_savings_from_interest)}`}
            sub={`Year-1 interest deduction (capped at ₹2L × tax slab)`}
            tone="positive"
          />
          <TaxRow
            label="Rental Income Tax"
            value={`-${formatINR(data.rental_tax_liability)}`}
            sub="After 30% standard deduction (Sec 24(a))"
            tone="negative"
          />
          {data.tds_on_rent > 0 && (
            <TaxRow
              label="TDS on Rent (Sec 194I)"
              value={formatINR(data.tds_on_rent)}
              sub="Tenant deducts 10% TDS if annual rent > ₹2.4L — claimable against tax"
              tone="neutral"
            />
          )}
          <TaxRow
            label="Net Annual Tax Benefit"
            value={data.net_tax_benefit >= 0
              ? `+${formatINR(data.net_tax_benefit)}`
              : formatINR(data.net_tax_benefit)}
            tone={data.net_tax_benefit >= 0 ? "positive" : "negative"}
          />
        </Section>

        {/* Exit / Capital Gains */}
        <Section title="Exit — Capital Gains (Budget 2024)" accent="border-rose-400">
          <TaxRow label="Capital Gains" value={formatINR(data.capital_gains)}
            sub={data.capital_gains > 0 ? "Sale price minus purchase price" : "No gains at this tenure"} />
          <TaxRow
            label="LTCG Tax (12.5% flat)"
            value={`-${formatINR(data.capital_gains_tax)}`}
            sub="Budget 2024: Indexation removed. Flat 12.5% on gains."
            tone="negative"
          />
          {data.tds_on_sale > 0 && (
            <TaxRow
              label="TDS on Sale (Sec 194IA)"
              value={formatINR(data.tds_on_sale)}
              sub="Buyer deducts 1% TDS on sale value > ₹50L — claimable against tax liability"
              tone="neutral"
            />
          )}
          <TaxRow
            label="CG Tax After Best Exemption"
            value={data.effective_cg_tax_after_exemptions === 0
              ? "₹0 (fully exempt)"
              : `-${formatINR(data.effective_cg_tax_after_exemptions)}`}
            tone={data.effective_cg_tax_after_exemptions === 0 ? "positive" : "negative"}
          />
        </Section>

        {/* Section 54 family — only show if LTCG eligible */}
        {data.section_54_eligible && (
          <Section title="Available Exemptions (LTCG Only)" accent="border-emerald-400">
            <TaxRow
              label="Section 54 — Reinvest in New Property"
              value={`Save ${formatINR(data.capital_gains_tax)}`}
              sub={`Reinvest ${formatINR(data.section_54_exemption)} in a new residential property within 2 years`}
              tone="positive"
            />
            <TaxRow
              label="Section 54EC — NHAI / REC Bonds"
              value={`Save ${formatINR(data.section_54ec_exemption * 0.125)}`}
              sub={`Invest up to ${formatINR(Math.min(data.capital_gains, 5_000_000))} in govt bonds within 6 months (max ₹50L)`}
              tone="positive"
            />
            {data.section_54f_eligible && (
              <TaxRow
                label="Section 54F — Full Sale Exemption"
                value={`Save ${formatINR(data.capital_gains_tax)}`}
                sub="If you own no other residential property and reinvest full sale proceeds"
                tone="positive"
              />
            )}
            {hasTaxSaving && (
              <div className="mt-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-3 py-2">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  💡 Max tax saving potential: {formatINR(data.tax_saving_potential)} — consult a CA to claim the right exemption for your situation
                </p>
              </div>
            )}
          </Section>
        )}

        {/* Footer summary */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-700/50 px-3 py-2.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Indexed Cost</p>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {formatINR(data.indexed_cost)}
            </p>
            <p className="text-xs text-slate-400">{data.indexation_factor.toFixed(2)}x factor (ref only)</p>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-700/50 px-3 py-2.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Post-Tax IRR</p>
            <p className="text-sm font-semibold text-primary-700 dark:text-primary-400">
              {formatPercent(data.post_tax_irr)}
            </p>
            <p className="text-xs text-slate-400">After all taxes, best exemption</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 pt-1">
          ⚠ Tax analysis is indicative. Consult a CA for your specific situation. Section 54 exemptions depend on reinvestment timing and individual circumstances.
        </p>
      </div>
    </div>
  );
}
