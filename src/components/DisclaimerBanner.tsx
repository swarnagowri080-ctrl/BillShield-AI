import React from 'react';
import { Info } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export const DisclaimerBanner: React.FC<DisclaimerBannerProps> = ({ compact = false }) => {
  return (
    <div
      role="note"
      className={`rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 ${
        compact ? 'px-4 py-3 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium text-slate-900 dark:text-slate-100">
            Educational &amp; Decision-Support Notice
          </p>
          <p className="leading-relaxed">
            Flags indicate items that may need review. They do not prove billing misconduct, and this tool does not provide legal, medical, insurance, or financial advice. This prototype processes sample data locally in your browser.
          </p>
        </div>
      </div>
    </div>
  );
};
