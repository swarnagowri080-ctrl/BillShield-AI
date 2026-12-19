import React from 'react';
import { Check, Loader2 } from 'lucide-react';

export const PROCESSING_STEPS = [
  'Uploading document',
  'Reading bill',
  'Extracting line items',
  'Checking calculations',
  'Running forensic rules',
  'Preparing audit report',
];

interface ProcessingStepperProps {
  activeStepIndex: number;
  percent: number;
  infoMessage: string;
}

export const ProcessingStepper: React.FC<ProcessingStepperProps> = ({
  activeStepIndex,
  percent,
  infoMessage,
}) => {
  return (
    <div className="rounded-xl border border-[#E9DDE0] bg-white p-6 sm:p-8 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
      <div className="flex items-center justify-between border-b border-[#E9DDE0] pb-4 dark:border-[#3D202A]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
            Processing Hospital Bill
          </h2>
          <p className="mt-1 text-xs text-[#786B70] dark:text-[#B9A7AD]">
            Please wait while each step finishes in sequence.
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-[#800020] tabular-nums dark:text-[#F4A7BB]">
          {percent}%
        </span>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F1E9DF] dark:bg-[#3D202A]">
        <div
          className="h-full bg-[#800020] transition-all duration-300 dark:bg-[#C87591]"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ol className="mt-6 space-y-3">
        {PROCESSING_STEPS.map((label, idx) => {
          const isDone = idx < activeStepIndex;
          const isCurrent = idx === activeStepIndex;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
                isCurrent
                  ? 'border-[#C87591] bg-[#F8E9ED]/70 font-semibold text-[#5C1028] dark:border-[#A33A5B] dark:bg-[#3A1723] dark:text-[#F8E9ED]'
                  : isDone
                    ? 'border-[#E9DDE0] bg-[#FAF7F2] text-[#30232A] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#D5C5CA]'
                    : 'border-[#E9DDE0]/70 bg-white text-[#786B70] dark:border-[#3D202A]/60 dark:bg-[#221118] dark:text-[#786B70]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                  isDone
                    ? 'bg-teal-600 text-white'
                    : isCurrent
                      ? 'bg-[#800020] text-white'
                      : 'border border-[#E9DDE0] text-[#786B70] dark:border-[#3D202A]'
                }`}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isCurrent ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
        {infoMessage}
      </div>
    </div>
  );
};
