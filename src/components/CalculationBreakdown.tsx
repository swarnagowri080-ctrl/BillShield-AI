import React from 'react';
import { Calculator, Info } from 'lucide-react';
import { CalculationDetails, UserSettings } from '../types/audit';
import { formatCurrency } from '../utils/formatters';

interface CalculationBreakdownProps {
  calculation: CalculationDetails;
  settings: UserSettings;
  isCurrencyResult?: boolean;
}

export const CalculationBreakdown: React.FC<CalculationBreakdownProps> = ({
  calculation,
  settings,
  isCurrencyResult = true,
}) => {
  const fmtVal = (v: number) =>
    isCurrencyResult ? formatCurrency(v, settings.currency) : String(v);

  return (
    <div className="rounded-xl border border-[#E9DDE0] bg-[#FAF7F2] p-4 space-y-3 dark:border-[#3D202A] dark:bg-[#160C10]">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
        <Calculator className="h-4 w-4 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
        <span>Deterministic Rule Formula &amp; Inputs</span>
      </div>

      <div className="rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 font-mono text-xs text-[#30232A] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#E9DDE0]">
        {calculation.formula}
      </div>

      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Object.entries(calculation.inputs).map(([key, val]) => (
          <div
            key={key}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 text-xs dark:border-[#3D202A] dark:bg-[#221118]"
          >
            <dt className="text-[#786B70] dark:text-[#B9A7AD]">{key}</dt>
            <dd className="font-mono font-medium text-[#30232A] tabular-nums dark:text-white">
              {typeof val === 'number' && !/count|days|nights|occurrences/i.test(key)
                ? formatCurrency(val, settings.currency)
                : String(val)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-[#E9DDE0] pt-3 dark:border-[#3D202A]">
        <div className="rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 dark:border-[#3D202A] dark:bg-[#221118]">
          <span className="block text-[11px] text-[#786B70] dark:text-[#B9A7AD]">Expected Reference</span>
          <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
            {fmtVal(calculation.expectedValue)}
          </span>
        </div>
        <div className="rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 dark:border-[#3D202A] dark:bg-[#221118]">
          <span className="block text-[11px] text-[#786B70] dark:text-[#B9A7AD]">Billed / Observed</span>
          <span className="font-mono text-sm font-semibold text-[#30232A] tabular-nums dark:text-white">
            {fmtVal(calculation.actualValue)}
          </span>
        </div>
        <div className="rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 dark:border-[#3D202A] dark:bg-[#221118]">
          <span className="block text-[11px] text-[#786B70] dark:text-[#B9A7AD]">Variance Requiring Review</span>
          <span className="font-mono text-sm font-bold text-[#800020] tabular-nums dark:text-[#F4A7BB]">
            {fmtVal(calculation.difference)}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-[#786B70] dark:text-[#B9A7AD]">
        <p className="flex items-start gap-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A33A5B]" aria-hidden="true" />
          <span>{calculation.contextNote}</span>
        </p>
        <p className="pl-5 text-[11px] text-[#786B70]/90 dark:text-[#B9A7AD]/80">
          External Market Price Comparison: {calculation.marketComparisonNote}
        </p>
      </div>
    </div>
  );
};
