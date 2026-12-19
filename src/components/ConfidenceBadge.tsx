import React from 'react';
import { CheckCircle2, HelpCircle } from 'lucide-react';
import { ConfidenceLevel, UserSettings } from '../types/audit';

interface ConfidenceBadgeProps {
  confidence: ConfidenceLevel;
  score: number;
  displayMode?: UserSettings['confidenceDisplay'];
}

export const ConfidenceBadge: React.FC<ConfidenceBadgeProps> = ({
  confidence,
  score,
  displayMode = 'percentage',
}) => {
  const labelText =
    confidence === 'high'
      ? 'High confidence'
      : confidence === 'medium'
        ? 'Medium confidence'
        : 'Needs manual check';

  const colorClass =
    confidence === 'high'
      ? 'text-teal-700 dark:text-teal-400'
      : confidence === 'medium'
        ? 'text-slate-700 dark:text-slate-300'
        : 'text-amber-700 dark:text-amber-400';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium tabular-nums whitespace-nowrap ${colorClass}`}>
      {confidence === 'high' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{displayMode === 'percentage' ? `${score}% (${labelText})` : labelText}</span>
    </span>
  );
};
