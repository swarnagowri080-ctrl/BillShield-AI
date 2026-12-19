import React, { useState } from 'react';
import { Trash2, Shield, Moon, Sun, Database } from 'lucide-react';
import { UserSettings } from '../types/audit';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ResilientImage } from '../components/ResilientImage';

interface SettingsPrivacyPageProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onClearAllData: () => void;
}

export const SettingsPrivacyPage: React.FC<SettingsPrivacyPageProps> = ({
  settings,
  onUpdateSettings,
  onClearAllData,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedBanner, setClearedBanner] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Settings &amp; Privacy Architecture
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure audit thresholds, display preferences, and review prototype data handling boundaries.
        </p>
      </div>

      {clearedBanner && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
          All locally stored audit history, preferences, and prototype sign-in state have been cleared from this browser.
        </div>
      )}

      {/* Settings Grid */}
      <section id="settings-section" className="rounded-xl border border-[#E9DDE0] bg-white p-6 space-y-6 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <h2 className="font-display text-lg font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
          Audit &amp; Display Preferences
        </h2>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-currency" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Currency Display
            </label>
            <select
              id="setting-currency"
              value={settings.currency}
              onChange={(e) =>
                onUpdateSettings({ ...settings, currency: e.target.value as UserSettings['currency'] })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="INR">Indian Rupee (INR ₹)</option>
              <option value="USD">US Dollar (USD $)</option>
            </select>
          </div>

          <div>
            <label htmlFor="setting-date-format" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Date Format
            </label>
            <select
              id="setting-date-format"
              value={settings.dateFormat}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  dateFormat: e.target.value as UserSettings['dateFormat'],
                })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="DD MMM YYYY">13 Nov 2026</option>
              <option value="DD/MM/YYYY">13/11/2026</option>
              <option value="YYYY-MM-DD">2026-11-13</option>
            </select>
          </div>

          <div>
            <label htmlFor="setting-misc-threshold" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Miscellaneous-Charge Flag Threshold ({settings.currency})
            </label>
            <input
              id="setting-misc-threshold"
              type="number"
              min={0}
              step={100}
              value={settings.miscChargeThreshold}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  miscChargeThreshold: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Vague miscellaneous/handling fees above this threshold are flagged for itemization.
            </p>
          </div>

          <div>
            <label htmlFor="setting-confidence" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Confidence Display Preference
            </label>
            <select
              id="setting-confidence"
              value={settings.confidenceDisplay}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  confidenceDisplay: e.target.value as UserSettings['confidenceDisplay'],
                })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="percentage">Percentage &amp; label (e.g. 94% High confidence)</option>
              <option value="label">Qualitative label only (e.g. High confidence)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.hideSensitiveByDefault}
              onChange={(e) =>
                onUpdateSettings({ ...settings, hideSensitiveByDefault: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-[#800020]"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Mask patient name, UHID, and policy numbers by default in printable reports
            </span>
          </label>

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, darkMode: !settings.darkMode })}
            className="inline-flex items-center gap-2 rounded-lg border border-[#800020] bg-white px-4 py-2 text-xs font-semibold text-[#800020] hover:bg-[#F8E9ED] dark:border-[#A33A5B] dark:bg-[#160C10] dark:text-[#F4A7BB] whitespace-nowrap"
          >
            {settings.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            <span>{settings.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Clear Local Prototype Data</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Remove all saved audits, notes, and settings from browser localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-950 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Local Data</span>
          </button>
        </div>
      </section>

      {/* Privacy & Production Guidance */}
      <section id="privacy-section" className="rounded-xl border border-[#E9DDE0] bg-white p-6 space-y-5 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center border-b border-[#E9DDE0] pb-5 dark:border-[#3D202A]">
          <div className="md:col-span-8">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                Privacy, Data Handling &amp; Production Safeguards
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
              Understand how your prototype session handles bill data locally and what security architecture is required before storing real medical records in production.
            </p>
          </div>
          <div className="md:col-span-4 overflow-hidden rounded-lg border border-[#E9DDE0] dark:border-[#3D202A]">
            <ResilientImage
              src="/src/assets/images/privacy_vault_shield_1797512177227.jpg"
              alt="Burgundy padlock and frosted shield representing healthcare data security"
              fallbackTitle="Privacy Safeguards"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              What Information Is Processed
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              This prototype processes hospital names, bill numbers, admission/discharge dates, itemized billing descriptions, quantities, unit prices, taxes, and summary figures. Uploaded PDFs and images are transcribed via our server-side extraction endpoint with zero server retention (<code className="font-mono">store: false</code>), while patient and hospital details remain locked as extracted.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Prototype Storage &amp; Retention Limits
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              Saved audit snapshots and settings are persisted in browser <code className="font-mono">localStorage</code> solely for demonstration continuity across page reloads. Data persists on your device until cleared manually or via browser storage settings.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Why localStorage Is Not Suitable for Production Medical Data
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              Browser <code className="font-mono">localStorage</code> is unencrypted at rest on the client device, lacks role-based access control, has no immutable audit trail, and is unsuitable for Protected Health Information (PHI) or real clinical billing records.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Requirements for Production Deployment
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              A production healthcare-finance deployment requires end-to-end TLS &amp; at-rest KMS encryption, strong multi-factor authentication, role-based access controls, immutable audit logging, strict retention and deletion policies, explicit consent management, server-side AI key isolation, and applicable healthcare privacy compliance (e.g., DISHA/DPDP Act in India or HIPAA in the US).
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <Database className="h-4 w-4 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
            <span>Server-Side Extraction Architecture</span>
          </div>
          <p className="mt-1.5 leading-relaxed">
            Uploaded PDFs and bill images are processed on the server (<code className="font-mono">server.ts</code>) using structured JSON extraction via the Interactions API with <code className="font-mono">store: false</code> and explicit consent verification, while keeping all arithmetic and forensic rule checks deterministic in TypeScript.
          </p>
        </div>
      </section>

      <DisclaimerBanner />

      <ConfirmationDialog
        open={confirmClear}
        title="Clear all local prototype data?"
        description="This will erase all saved audit history, user notes, and custom settings from your browser's localStorage. Are you sure you want to continue?"
        confirmLabel="Clear Everything"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearAllData();
          setConfirmClear(false);
          setClearedBanner(true);
        }}
      />
    </div>
  );
};
