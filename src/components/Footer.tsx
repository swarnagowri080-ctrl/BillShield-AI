import React from 'react';
import { AppView } from '../types/audit';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (view: AppView, anchorId?: string) => void;
  onStartDemo: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onStartDemo }) => {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-7 w-7" />
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                BillShield AI
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              An educational and decision-support prototype designed to help patients, families, and healthcare billing reviewers spot potential mathematical, date, and duplicate discrepancies in hospital statements.
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
              Educational prototype: sample data is processed locally in your browser. Findings indicate items requiring clarification and do not constitute legal, medical, insurance, or financial advice.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Workflow</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Upload Hospital Bill
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onStartDemo}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Try Fictional Demo Bill
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Local Audit History
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Trust & Guidance</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('landing', 'how-it-works')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('landing', 'faq')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Privacy & Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <span>BillShield AI Prototype · Local Browser Session</span>
          <span>Flags indicate items needing verification, not proof of billing misconduct.</span>
        </div>
      </div>
    </footer>
  );
};
