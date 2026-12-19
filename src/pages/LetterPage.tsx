import React from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import { AuditReport, ClarificationLetter, UserSettings } from '../types/audit';
import { ClarificationLetterEditor } from '../components/ClarificationLetterEditor';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ResilientImage } from '../components/ResilientImage';

interface LetterPageProps {
  report: AuditReport;
  letter: ClarificationLetter;
  settings: UserSettings;
  onChangeLetter: (updated: ClarificationLetter) => void;
  onRegenerate: (selectedIds: string[], senderName: string, senderContact: string) => void;
  onBackToDashboard: () => void;
  onOpenReport: () => void;
}

export const LetterPage: React.FC<LetterPageProps> = ({
  report,
  letter,
  settings,
  onChangeLetter,
  onRegenerate,
  onBackToDashboard,
  onOpenReport,
}) => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Hospital Billing Clarification Letter
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Customize and send a polite, structured request for itemized review and supporting vouchers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Full Report</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 overflow-hidden rounded-xl border border-[#E9DDE0] bg-[#F8E9ED] sm:flex-row sm:items-center dark:border-[#4A2532] dark:bg-[#2C131C] no-print">
        <div className="sm:w-52 shrink-0">
          <ResilientImage
            src="/src/assets/images/clarification_letter_desk_1797512178132.jpg"
            alt="Folded cream stationery and burgundy portfolio prepared for hospital billing inquiry"
            fallbackTitle="Formal Clarification Draft"
            className="h-36 sm:h-full w-full object-cover"
          />
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#800020] dark:text-[#F4A7BB]">
            Professional &amp; Non-Accusatory Correspondence
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#30232A] dark:text-[#E9DDE0]">
            Select the findings you wish to question below, enter your contact details, and print or download a structured letter requesting itemized vouchers and reconciliation.
          </p>
        </div>
      </div>

      <ClarificationLetterEditor
        letter={letter}
        findings={report.findings}
        settings={settings}
        onChangeLetter={onChangeLetter}
        onRegenerate={onRegenerate}
      />

      <div className="no-print">
        <DisclaimerBanner compact />
      </div>
    </div>
  );
};
