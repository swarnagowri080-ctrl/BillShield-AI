import React from 'react';
import { X, ArrowUpRight, CheckCircle2, HelpCircle, ThumbsUp } from 'lucide-react';
import { AuditFinding, BillLineItem, FindingStatus, UserSettings } from '../types/audit';
import { formatCurrency, formatDate } from '../utils/formatters';
import { RiskBadge } from './RiskBadge';
import { ConfidenceBadge } from './ConfidenceBadge';
import { CalculationBreakdown } from './CalculationBreakdown';

interface FindingDetailDrawerProps {
  finding: AuditFinding | null;
  affectedLines: BillLineItem[];
  settings: UserSettings;
  onClose: () => void;
  onUpdateStatus: (findingId: string, status: FindingStatus) => void;
  onUpdateNotes: (findingId: string, notes: string) => void;
  onOpenFullPage: (findingId: string) => void;
}

export const FindingDetailDrawer: React.FC<FindingDetailDrawerProps> = ({
  finding,
  affectedLines,
  settings,
  onClose,
  onUpdateStatus,
  onUpdateNotes,
  onOpenFullPage,
}) => {
  if (!finding) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Finding details: ${finding.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-[#30232A]/50 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#E9DDE0] bg-white shadow-2xl dark:border-[#3D202A] dark:bg-[#221118]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E9DDE0] bg-[#FAF7F2] px-6 py-4 dark:border-[#3D202A] dark:bg-[#160C10]">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <RiskBadge severity={finding.status === 'accepted' ? 'verified' : finding.severity} />
              <span aria-hidden="true" className="text-[#E9DDE0] dark:text-[#3D202A]">·</span>
              <ConfidenceBadge
                confidence={finding.confidence}
                score={finding.confidenceScore}
                displayMode={settings.confidenceDisplay}
              />
              <span aria-hidden="true" className="text-[#E9DDE0] dark:text-[#3D202A]">·</span>
              <span className="font-mono text-[#786B70] dark:text-[#B9A7AD]">{finding.ruleId}</span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold text-[#5C1028] dark:text-[#F8E9ED]">
              {finding.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close finding drawer"
            className="rounded-lg p-1.5 text-[#786B70] hover:bg-[#F8E9ED] hover:text-[#800020] dark:hover:bg-[#3A1723]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E9DDE0] bg-[#FAF7F2] p-4 dark:border-[#3D202A] dark:bg-[#160C10]">
            <div>
              <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Billed Amount Involved</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#30232A] tabular-nums dark:text-white">
                {formatCurrency(finding.billedAmount, settings.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Amount Requiring Clarification</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#800020] tabular-nums dark:text-[#F4A7BB]">
                {formatCurrency(finding.questionableAmount, settings.currency)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              What Was Detected &amp; Why It Matters
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#30232A] dark:text-[#E9DDE0]">
              {finding.description}
            </p>
          </div>

          <CalculationBreakdown calculation={finding.calculation} settings={settings} />

          {affectedLines.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                Related Bill Line Items ({affectedLines.length})
              </h3>
              <div className="mt-2 divide-y divide-[#E9DDE0] rounded-xl border border-[#E9DDE0] bg-white dark:divide-[#3D202A] dark:border-[#3D202A] dark:bg-[#160C10]">
                {affectedLines.map((line) => (
                  <div key={line.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#30232A] dark:text-[#F6EFF1]">{line.description}</p>
                      <p className="mt-0.5 text-[#786B70] tabular-nums dark:text-[#B9A7AD]">
                        {line.id} · {formatDate(line.date, settings.dateFormat)} · Qty {line.quantity} × {formatCurrency(line.unitPrice, settings.currency)}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#5C1028] tabular-nums shrink-0 dark:text-[#F8E9ED]">
                      {formatCurrency(line.lineTotal, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Information to Request from Hospital Billing
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#30232A] dark:text-[#E9DDE0]">
              {finding.questionsToAsk.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>

          {/* Review status buttons */}
          <div>
            <p className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Review Decision
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onUpdateStatus(finding.id, 'reviewed')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  finding.status === 'reviewed'
                    ? 'border-[#800020] bg-[#800020] text-white'
                    : 'border-[#E9DDE0] bg-white text-[#30232A] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#E9DDE0]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark Reviewed</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(finding.id, 'accepted')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  finding.status === 'accepted'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-[#E9DDE0] bg-white text-[#30232A] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#E9DDE0]'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Accept Charge</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(finding.id, 'needs_clarification')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  finding.status === 'needs_clarification'
                    ? 'border-[#5C1028] bg-[#F8E9ED] text-[#5C1028] dark:bg-[#3A1723] dark:text-[#F8E9ED]'
                    : 'border-[#E9DDE0] bg-white text-[#30232A] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#E9DDE0]'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Needs Clarification</span>
              </button>
            </div>
          </div>

          {/* User Notes */}
          <div>
            <label
              htmlFor="drawer-user-notes"
              className="block text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]"
            >
              Your Notes (Included in Audit Report)
            </label>
            <textarea
              id="drawer-user-notes"
              rows={3}
              value={finding.userNotes}
              onChange={(e) => onUpdateNotes(finding.id, e.target.value)}
              placeholder="Add observations, call timestamps, or discharge summary references..."
              className="mt-1.5 w-full rounded-lg border border-[#E9DDE0] bg-white p-3 text-sm text-[#30232A] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E9DDE0] bg-[#FAF7F2] px-6 py-3.5 dark:border-[#3D202A] dark:bg-[#160C10]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#800020] bg-white px-4 py-2 text-xs font-semibold text-[#800020] hover:bg-[#F8E9ED] dark:bg-[#221118] dark:text-[#F4A7BB]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onOpenFullPage(finding.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5C1028] px-4 py-2 text-xs font-semibold text-white hover:bg-[#800020]"
          >
            <span>Open Focused Finding Page</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
