import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Save, ShieldCheck, AlertTriangle } from 'lucide-react';
import { HospitalBill, UserSettings } from '../types/audit';
import { EditableBillForm } from '../components/EditableBillForm';
import { EditableLineItemsTable } from '../components/EditableLineItemsTable';
import { validateExtractedData } from '../services/billService';

interface ExtractedReviewPageProps {
  bill: HospitalBill;
  settings: UserSettings;
  onUpdateBill: (updated: HospitalBill) => void;
  onRunAudit: (billToAudit: HospitalBill) => void;
  isBusy: boolean;
}

export const ExtractedReviewPage: React.FC<ExtractedReviewPageProps> = ({
  bill,
  settings,
  onUpdateBill,
  onRunAudit,
  isBusy,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const validation = validateExtractedData(bill);

  const handleSaveChanges = () => {
    onUpdateBill(bill);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleRunAudit = () => {
    if (isBusy) return;
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }
    setValidationErrors([]);
    onRunAudit(bill);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{bill.isDemo ? 'Fictional Demo Bill' : bill.fileName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Overall Extraction Confidence: {bill.extractionConfidence}%</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#5C1028] sm:text-3xl dark:text-[#F8E9ED]">
            Review &amp; Verify Extracted Bill Details
          </h1>
          <p className="mt-1 text-sm text-[#786B70] dark:text-[#B9A7AD]">
            Patient and hospital details are locked exactly as printed on your uploaded document. Confirm summary figures and line items before auditing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSaveChanges}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DDE0] bg-white px-4 py-2.5 text-sm font-semibold text-[#5C1028] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED] dark:hover:bg-[#3A1723] whitespace-nowrap"
          >
            {savedNotice ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span>Changes Saved</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Save Changes</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5C1028] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#800020] disabled:opacity-50 whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Run Forensic Audit</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {bill.isDemo && (
        <div className="rounded-xl border border-[#E9DDE0] bg-[#F8E9ED]/70 px-4 py-3 text-xs text-[#5C1028] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED]">
          <strong>Fictional Demo Mode:</strong> All patient, doctor, hospital, and policy data shown below is synthetic and created for testing BillShield AI. Patient and hospital identity fields remain read-only; you may verify line items or run the audit directly.
        </div>
      )}

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
        >
          <p className="font-semibold">Please fix the following before running the audit:</p>
          <ul className="mt-1 list-disc pl-5 text-xs space-y-1">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div className="space-y-1">
            {validation.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        </div>
      )}

      <EditableBillForm bill={bill} settings={settings} onChange={onUpdateBill} />

      <EditableLineItemsTable
        lineItems={bill.lineItems}
        settings={settings}
        onUpdateItems={(items) => onUpdateBill({ ...bill, lineItems: items })}
      />

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleRunAudit}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg bg-[#5C1028] px-6 py-3 text-sm font-semibold text-white hover:bg-[#800020] disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Run Forensic Audit</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
