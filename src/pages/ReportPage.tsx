import React, { useState } from 'react';
import { ArrowLeft, Printer, Download, FileSpreadsheet, Mail, Eye, EyeOff } from 'lucide-react';
import { AuditReport, UserSettings } from '../types/audit';
import { ReportPreview } from '../components/ReportPreview';
import { roundCurrency } from '../utils/formatters';

interface ReportPageProps {
  report: AuditReport;
  settings: UserSettings;
  onBack: () => void;
  onGenerateLetter: () => void;
  onToggleMask: (hide: boolean) => void;
}

export const ReportPage: React.FC<ReportPageProps> = ({
  report,
  settings,
  onBack,
  onGenerateLetter,
  onToggleMask,
}) => {
  const [printHint, setPrintHint] = useState(false);

  const handlePrint = () => {
    setPrintHint(false);
    window.print();
  };

  const handleDownloadPdf = () => {
    setPrintHint(true);
    window.print();
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };

    const rows: string[] = [
      ['Section', 'ID', 'Date/Rule', 'Category/Severity', 'Description', 'Billed Amount', 'Questionable Amount', 'Status', 'Notes'].map(escapeCsv).join(','),
    ];

    report.bill.lineItems.forEach((li) => {
      rows.push(
        [
          'Line Item',
          li.id,
          li.date,
          li.category,
          li.description,
          roundCurrency(li.lineTotal),
          '',
          `Conf ${li.extractionConfidence}%`,
          `Qty ${li.quantity} x ${li.unitPrice} + Tax ${li.tax}`,
        ]
          .map(escapeCsv)
          .join(',')
      );
    });

    report.findings.forEach((f) => {
      rows.push(
        [
          'Audit Finding',
          f.id,
          f.ruleId,
          f.severity,
          f.title,
          roundCurrency(f.billedAmount),
          roundCurrency(f.questionableAmount),
          f.status,
          f.userNotes || f.recommendedAction,
        ]
          .map(escapeCsv)
          .join(',')
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BillShield_Audit_${report.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center dark:border-slate-800 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Audit Report Preview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleMask(!report.hideSensitiveInfo)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {report.hideSensitiveInfo ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Identifiers</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Sensitive Information</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={onGenerateLetter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Clarification Letter</span>
          </button>
        </div>
      </div>

      {printHint && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200 no-print">
          Tip: In your browser print dialog, choose <strong>Save as PDF</strong> as the destination to save a clean PDF copy of this report.
        </div>
      )}

      <ReportPreview
        report={report}
        settings={settings}
        hideSensitive={report.hideSensitiveInfo}
      />
    </div>
  );
};
