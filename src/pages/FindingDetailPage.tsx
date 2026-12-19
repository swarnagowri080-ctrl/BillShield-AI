import React from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, ThumbsUp, Calendar, FileText } from 'lucide-react';
import { AuditFinding, AuditReport, FindingStatus, UserSettings } from '../types/audit';
import { formatCurrency, formatDate } from '../utils/formatters';
import { RiskBadge } from '../components/RiskBadge';
import { ConfidenceBadge } from '../components/ConfidenceBadge';
import { CalculationBreakdown } from '../components/CalculationBreakdown';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

interface FindingDetailPageProps {
  report: AuditReport;
  finding: AuditFinding;
  settings: UserSettings;
  onBack: () => void;
  onUpdateStatus: (findingId: string, status: FindingStatus) => void;
  onUpdateNotes: (findingId: string, notes: string) => void;
  onGenerateLetterForFinding: (findingId: string) => void;
}

export const FindingDetailPage: React.FC<FindingDetailPageProps> = ({
  report,
  finding,
  settings,
  onBack,
  onUpdateStatus,
  onUpdateNotes,
  onGenerateLetterForFinding,
}) => {
  const affectedLines = report.bill.lineItems.filter((li) =>
    finding.affectedItemIds.includes(li.id)
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Audit Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => onGenerateLetterForFinding(finding.id)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Include in Clarification Letter</span>
        </button>
      </div>

      {/* Main header card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <RiskBadge severity={finding.severity} />
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <ConfidenceBadge
            confidence={finding.confidence}
            score={finding.confidenceScore}
            displayMode={settings.confidenceDisplay}
          />
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            {finding.id} · {finding.ruleId}
          </span>
        </div>

        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {finding.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {finding.description}
        </p>

        {/* Side-by-side comparison */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500 dark:text-slate-400">Billed / Observed Amount</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatCurrency(finding.billedAmount, settings.currency)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500 dark:text-slate-400">Expected Reference Value</p>
            <p className="mt-1 font-mono text-xl font-semibold text-teal-700 tabular-nums dark:text-teal-400">
              {formatCurrency(finding.calculation.expectedValue, settings.currency)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500 dark:text-slate-400">Amount Requiring Clarification</p>
            <p className="mt-1 font-mono text-xl font-semibold text-amber-700 tabular-nums dark:text-amber-400">
              {formatCurrency(finding.questionableAmount, settings.currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Mathematical Explanation & Timeline Context */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <CalculationBreakdown calculation={finding.calculation} settings={settings} />

          {/* Affected Bill Lines */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Affected Bill Lines ({affectedLines.length})
            </h2>
            {affectedLines.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                This check evaluates bill summary reconciliation totals rather than an individual line item.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                {affectedLines.map((line) => (
                  <div key={line.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {line.description}
                      </p>
                      <p className="mt-0.5 text-slate-500 tabular-nums dark:text-slate-400">
                        Line {line.id} · Page {line.sourcePage} · {formatDate(line.date, settings.dateFormat)} · Category: {line.category} · Code: {line.code || 'N/A'}
                      </p>
                      <p className="mt-0.5 font-mono text-slate-600 tabular-nums dark:text-slate-400">
                        Qty {line.quantity} × {formatCurrency(line.unitPrice, settings.currency)} + Tax {formatCurrency(line.tax, settings.currency)} − Disc {formatCurrency(line.discount, settings.currency)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0 dark:text-white">
                      {formatCurrency(line.lineTotal, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Timeline Context */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Calendar className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>Timeline Context</span>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Admission Date</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {formatDate(report.bill.patient.admissionDate, settings.dateFormat)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Discharge Date</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {formatDate(report.bill.patient.dischargeDate, settings.dateFormat)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Bill Issue Date</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {formatDate(report.bill.hospital.billDate, settings.dateFormat)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Supporting Evidence & Questions */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Supporting Evidence from Uploaded Bill
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                {finding.evidence.map((ev) => (
                  <li key={ev}>{ev}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Questions to Ask the Billing Department
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700 dark:text-slate-300">
                {finding.questionsToAsk.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Status & User Notes */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Finding Status</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateStatus(finding.id, 'reviewed')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    finding.status === 'reviewed'
                      ? 'border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reviewed</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(finding.id, 'accepted')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    finding.status === 'accepted'
                      ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Accepted</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(finding.id, 'needs_clarification')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    finding.status === 'needs_clarification'
                      ? 'border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Needs Clarification</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="detail-user-notes"
                className="block text-xs font-semibold text-slate-900 dark:text-white"
              >
                Your Notes
              </label>
              <textarea
                id="detail-user-notes"
                rows={4}
                value={finding.userNotes}
                onChange={(e) => onUpdateNotes(finding.id, e.target.value)}
                placeholder="Record notes from billing desk conversations or claim documents..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        </div>
      </div>

      <DisclaimerBanner compact />
    </div>
  );
};
