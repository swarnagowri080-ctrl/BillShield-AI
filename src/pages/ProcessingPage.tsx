import React, { useEffect, useState } from 'react';
import { ProcessingStepper } from '../components/ProcessingStepper';

interface ProcessingPageProps {
  activeStepIndex: number;
  percent: number;
  mode: 'extracting' | 'auditing';
}

const EDUCATIONAL_MESSAGES = [
  'Reading patient details, hospital header, and itemized billing tables directly from your document.',
  'Deterministic TypeScript rules verify quantity × unit price + tax − discount math.',
  'Patient and hospital details remain locked as printed while you verify summary totals and line items.',
  'Flags highlight items needing clarification—never automatic accusations.',
];

export const ProcessingPage: React.FC<ProcessingPageProps> = ({
  activeStepIndex,
  percent,
  mode,
}) => {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % EDUCATIONAL_MESSAGES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {mode === 'extracting' ? 'Extracting Structured Bill Data' : 'Running Forensic Audit Checks'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {mode === 'extracting'
            ? 'Preparing patient, hospital, summary, and line-item tables for your review.'
            : 'Evaluating all enabled deterministic rules and preparing your audit report.'}
        </p>
      </div>

      <ProcessingStepper
        activeStepIndex={activeStepIndex}
        percent={percent}
        infoMessage={EDUCATIONAL_MESSAGES[msgIndex]}
      />
    </div>
  );
};
