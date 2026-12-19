import React, { useState } from 'react';
import { HelpCircle, LucideIcon } from 'lucide-react';

interface SummaryMetricCardProps {
  label: string;
  value: string;
  subtext?: string;
  tooltip?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'teal' | 'amber' | 'red';
}

export const SummaryMetricCard: React.FC<SummaryMetricCardProps> = ({
  label,
  value,
  subtext,
  tooltip,
  icon: Icon,
  tone = 'default',
}) => {
  const [showTip, setShowTip] = useState(false);

  const valueColor =
    tone === 'red'
      ? 'text-[#800020] dark:text-[#F4A7BB]'
      : tone === 'amber'
        ? 'text-[#800020] dark:text-[#F4A7BB]'
        : tone === 'teal'
          ? 'text-[#5C1028] dark:text-[#F8E9ED]'
          : 'text-[#5C1028] dark:text-[#F8E9ED]';

  return (
    <div className="relative flex flex-col justify-between rounded-xl border border-[#E9DDE0] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-[#3D202A] dark:bg-[#221118]">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F8E9ED] text-[#800020] dark:bg-[#3A1723] dark:text-[#F4A7BB]">
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          )}
          <p className="text-xs font-semibold leading-snug text-[#5C1028] dark:text-[#E9DDE0]">
            {label}
          </p>
        </div>

        {tooltip && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowTip((v) => !v)}
              onMouseEnter={() => setShowTip(true)}
              onMouseLeave={() => setShowTip(false)}
              aria-label={`Explain ${label}`}
              className="text-[#786B70] hover:text-[#800020] dark:text-[#B9A7AD] dark:hover:text-[#F8E9ED]"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {showTip && (
              <div
                role="tooltip"
                className="absolute right-0 top-6 z-30 w-56 rounded-lg border border-[#E9DDE0] bg-[#5C1028] p-2.5 text-xs leading-relaxed text-white shadow-lg dark:border-[#4A2532]"
              >
                {tooltip}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <p className={`font-mono text-xl font-bold tabular-nums tracking-tight ${valueColor}`}>
          {value}
        </p>
        {subtext && (
          <p className="mt-1 text-xs text-[#786B70] dark:text-[#B9A7AD]">{subtext}</p>
        )}
      </div>
    </div>
  );
};
