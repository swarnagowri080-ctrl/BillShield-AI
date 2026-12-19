import React from 'react';
import { AuditReport, UserSettings } from '../types/audit';
import {
  formatCurrency,
  formatDate,
  maskIdentifier,
  maskPatientName,
} from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

interface ReportPreviewProps {
  report: AuditReport;
  settings: UserSettings;
  hideSensitive: boolean;
}

export const ReportPreview: React.FC<ReportPreviewProps> = ({
  report,
  settings,
  hideSensitive,
}) => {
  const { bill, findings, metrics } = report;

  const displayPatientName = hideSensitive
    ? maskPatientName(bill.patient.name)
    : bill.patient.name;
  const displayPatientId = hideSensitive
    ? maskIdentifier(bill.patient.patientId, 3)
    : bill.patient.patientId;
  const displayClaimNo = hideSensitive
    ? maskIdentifier(bill.admission.policyOrClaimNumber, 3)
    : bill.admission.policyOrClaimNumber;

  return (
    <article className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 sm:p-10 text-slate-900 shadow-xs print-shadow-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
      {/* Report Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start dark:border-slate-800">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-9 w-9 shrink-0" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              BillShield AI — Forensic Audit Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Informational Decision-Support Summary · Not Legal or Medical Advice
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-600 sm:text-right dark:text-slate-400">
          <p className="font-mono font-semibold text-slate-900 dark:text-white">
            Report ID: {report.id}
          </p>
          <p className="mt-0.5 tabular-nums">
            Generated: {formatDate(report.generatedAt.slice(0, 10), settings.dateFormat)}
          </p>
          <p className="mt-0.5 truncate max-w-xs">
            Document: {bill.fileName}
          </p>
        </div>
      </header>

      {/* Bill & Patient Metadata */}
      <section className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Hospital &amp; Admission Metadata
          </h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Facility</dt>
              <dd className="font-medium text-right">{bill.hospital.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Bill Number</dt>
              <dd className="font-mono">{bill.hospital.billNumber}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Bill Date</dt>
              <dd className="font-mono">{formatDate(bill.hospital.billDate, settings.dateFormat)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Stay Window</dt>
              <dd className="font-mono">
                {formatDate(bill.patient.admissionDate, settings.dateFormat)} to{' '}
                {formatDate(bill.patient.dischargeDate, settings.dateFormat)}
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Patient &amp; Policy Reference {hideSensitive ? '(Masked)' : ''}
          </h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Patient Name</dt>
              <dd className="font-medium">{displayPatientName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Patient ID / UHID</dt>
              <dd className="font-mono">{displayPatientId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Department</dt>
              <dd>{bill.admission.department}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Claim / Policy Ref</dt>
              <dd className="font-mono">{displayClaimNo}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Financial & Findings Summary */}
      <section className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Billed</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
            {formatCurrency(metrics.totalBilledAmount, settings.currency)}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Amount Requiring Review</p>
          <p className="mt-1 font-mono text-base font-semibold text-amber-700 tabular-nums dark:text-amber-400">
            {formatCurrency(metrics.potentiallyQuestionableAmount, settings.currency)}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Flagged Findings</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
            {findings.length} ({metrics.highPriorityCount} High)
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Patient Payable Stated</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
            {formatCurrency(bill.summary.patientPayable, settings.currency)}
          </p>
        </div>
      </section>

      {/* Detailed Findings */}
      <section className="mt-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Detailed Forensic Findings ({findings.length})
        </h3>
        {findings.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No issues were detected by the enabled checks. This does not guarantee that the bill is error-free.
          </p>
        ) : (
          <div className="space-y-4">
            {findings.map((f, idx) => (
              <div
                key={f.id}
                className="rounded-lg border border-slate-200 p-4 print-break-inside-avoid dark:border-slate-800"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      #{idx + 1} · {f.severity.toUpperCase()} PRIORITY · {f.ruleName} ({f.confidenceScore}% confidence)
                    </p>
                    <h4 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                      {f.title}
                    </h4>
                  </div>
                  <span className="font-mono text-sm font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                    Review: {formatCurrency(f.questionableAmount, settings.currency)}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {f.description}
                </p>

                <div className="mt-3 rounded bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  Formula: {f.calculation.formula} | Expected:{' '}
                  {formatCurrency(f.calculation.expectedValue, settings.currency)} | Observed:{' '}
                  {formatCurrency(f.calculation.actualValue, settings.currency)} | Difference:{' '}
                  {formatCurrency(f.calculation.difference, settings.currency)}
                </div>

                {f.questionsToAsk.length > 0 && (
                  <div className="mt-2.5 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Recommended question:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {f.questionsToAsk[0]}
                    </span>
                  </div>
                )}

                {f.userNotes.trim() && (
                  <div className="mt-2 rounded border border-sky-200 bg-sky-50/50 px-3 py-2 text-xs text-slate-700 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-slate-300">
                    <strong>Reviewer Notes:</strong> {f.userNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Limitations & Disclaimer */}
      <footer className="mt-8 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p className="font-semibold text-slate-700 dark:text-slate-300">
          Limitations &amp; Educational Disclaimer
        </p>
        <p className="mt-1">
          This report was generated by the BillShield AI prototype using deterministic rule checks on extracted bill data. Flagged items represent potential anomalies or discrepancies requiring clarification—they do not establish billing misconduct or fraud. Local regulations, insurer policy terms, package exclusions, and clinical context determine final charge validity. External market tariff comparisons are unavailable unless connected to a verified pricing database.
        </p>
      </footer>
    </article>
  );
};
