import React, { useState } from 'react';
import { Copy, Check, Printer, Download, RefreshCw } from 'lucide-react';
import { AuditFinding, ClarificationLetter, UserSettings } from '../types/audit';
import { formatCurrency } from '../utils/formatters';

interface ClarificationLetterEditorProps {
  letter: ClarificationLetter;
  findings: AuditFinding[];
  settings: UserSettings;
  onChangeLetter: (updated: ClarificationLetter) => void;
  onRegenerate: (selectedIds: string[], senderName: string, senderContact: string) => void;
}

export const ClarificationLetterEditor: React.FC<ClarificationLetterEditorProps> = ({
  letter,
  findings,
  settings,
  onChangeLetter,
  onRegenerate,
}) => {
  const [copied, setCopied] = useState(false);

  const toggleFinding = (id: string) => {
    const exists = letter.selectedFindingIds.includes(id);
    const nextIds = exists
      ? letter.selectedFindingIds.filter((x) => x !== id)
      : [...letter.selectedFindingIds, id];
    onRegenerate(nextIds, letter.senderName, letter.senderContact);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${letter.subject}\n\n${letter.body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownload = () => {
    const content = `Subject: ${letter.subject}\n\n${letter.body}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Clarification_Letter_${letter.billNumber || 'Bill'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Controls & Findings Selector */}
      <aside className="space-y-5 lg:col-span-4 no-print">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Sender Details
          </h2>
          <div>
            <label htmlFor="sender-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Your Full Name / Representative
            </label>
            <input
              id="sender-name"
              type="text"
              value={letter.senderName}
              onChange={(e) =>
                onRegenerate(letter.selectedFindingIds, e.target.value, letter.senderContact)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="sender-contact" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Contact Phone / Email
            </label>
            <input
              id="sender-contact"
              type="text"
              value={letter.senderContact}
              onChange={(e) =>
                onRegenerate(letter.selectedFindingIds, letter.senderName, e.target.value)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Included Findings ({letter.selectedFindingIds.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                onRegenerate(
                  findings.map((f) => f.id),
                  letter.senderName,
                  letter.senderContact
                )
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Select All</span>
            </button>
          </div>
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {findings.map((f) => {
              const checked = letter.selectedFindingIds.includes(f.id);
              return (
                <label
                  key={f.id}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 text-xs cursor-pointer hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFinding(f.id)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-sky-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{f.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-amber-700 tabular-nums dark:text-amber-400">
                      {formatCurrency(f.questionableAmount, settings.currency)}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Editable Letter Canvas */}
      <div className="space-y-4 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 no-print">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Editable Draft — Polite, Non-Accusatory Clarification Request
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 no-print">
            <label htmlFor="letter-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Subject Line
            </label>
            <input
              id="letter-subject"
              type="text"
              value={letter.subject}
              onChange={(e) => onChangeLetter({ ...letter, subject: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="print-only hidden mb-4 font-semibold text-sm">
            Subject: {letter.subject}
          </div>

          <label htmlFor="letter-body" className="sr-only">
            Clarification Letter Body
          </label>
          <textarea
            id="letter-body"
            rows={22}
            value={letter.body}
            onChange={(e) => onChangeLetter({ ...letter, body: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-4 font-sans text-sm leading-relaxed text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
};
