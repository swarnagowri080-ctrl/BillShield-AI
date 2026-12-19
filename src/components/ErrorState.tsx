import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to process request',
  message,
  retryLabel = 'Try Again',
  onRetry,
  secondaryLabel,
  onSecondaryAction,
}) => {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-left dark:border-red-900/60 dark:bg-red-950/30"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="font-display text-sm font-semibold text-red-900 dark:text-red-200">
            {title}
          </h3>
          <p className="mt-1 text-sm text-red-800 dark:text-red-300">{message}</p>
          {(onRetry || onSecondaryAction) && (
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="rounded-lg bg-[#5C1028] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#800020]"
                >
                  {retryLabel}
                </button>
              )}
              {onSecondaryAction && secondaryLabel && (
                <button
                  type="button"
                  onClick={onSecondaryAction}
                  className="rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-300"
                >
                  {secondaryLabel}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
