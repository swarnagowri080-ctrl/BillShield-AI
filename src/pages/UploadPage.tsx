import React, { useState } from 'react';
import { ArrowRight, PlayCircle, ShieldAlert } from 'lucide-react';
import { UploadDropzone } from '../components/UploadDropzone';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ResilientImage } from '../components/ResilientImage';

interface UploadPageProps {
  selectedFile: File | null;
  consentChecked: boolean;
  onSelectFile: (file: File | null) => void;
  onConsentChange: (checked: boolean) => void;
  onStartExtraction: (file: File) => void;
  onStartDemo: () => void;
  isBusy: boolean;
}

export const UploadPage: React.FC<UploadPageProps> = ({
  selectedFile,
  consentChecked,
  onSelectFile,
  onConsentChange,
  onStartExtraction,
  onStartDemo,
  isBusy,
}) => {
  const [uploadProgress, setUploadProgress] = useState(() => (selectedFile ? 100 : 0));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileSelected = (file: File) => {
    setErrorMessage(null);
    onSelectFile(file);
    setUploadProgress(100);
  };

  const handleRemoveFile = () => {
    onSelectFile(null);
    setUploadProgress(0);
    setErrorMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (!selectedFile) {
      setErrorMessage('Please select a hospital bill document (PDF, JPG, or PNG) or try the Demo Bill.');
      return;
    }
    if (!consentChecked) {
      setErrorMessage('Please confirm authorization and prototype notice before proceeding.');
      return;
    }
    onStartExtraction(selectedFile);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Upload Hospital Bill for Forensic Review
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Select an itemized inpatient or outpatient bill to extract and audit line by line.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartDemo}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg border border-[#800020] bg-white px-4 py-2.5 text-sm font-semibold text-[#800020] hover:bg-[#F8E9ED] disabled:opacity-50 dark:bg-[#221118] dark:text-[#F4A7BB] whitespace-nowrap shrink-0"
        >
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
          <span>Use Demo Bill</span>
        </button>
      </div>

      {/* Upload Tips & PII Redaction Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 flex flex-col justify-center rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <p className="font-semibold">Remove unnecessary personal information before uploading</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                For your privacy, cover or redact sensitive personal details that are not needed for line-item math checks (such as phone numbers, home street addresses, Aadhaar/PAN/SSN numbers, or bank details) before uploading real documents.
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 flex overflow-hidden rounded-xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="w-28 shrink-0">
            <ResilientImage
              src="/src/assets/images/upload_bill_scan_1797512177003.jpg"
              alt="Smartphone scanning an itemized medical statement in flat daylight"
              fallbackTitle="Clear Scan Tips"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-3.5 text-xs">
            <p className="font-semibold text-[#5C1028] dark:text-[#F8E9ED]">Best Scan Quality</p>
            <p className="mt-1 leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
              Keep all itemized columns, dates, and summary totals flat and clearly lit.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <UploadDropzone
          selectedFile={selectedFile}
          uploadProgress={uploadProgress}
          errorMessage={errorMessage}
          onFileSelected={handleFileSelected}
          onRemoveFile={handleRemoveFile}
          onError={(msg) => setErrorMessage(msg)}
        />

        {/* Consent Checkbox */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => {
                onConsentChange(e.target.checked);
                if (e.target.checked && errorMessage?.includes('authorization')) {
                  setErrorMessage(null);
                }
              }}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600 dark:border-slate-600 dark:bg-slate-800"
            />
            <span className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              I confirm that I am authorized to review this bill and understand that this tool provides informational findings, not legal or medical advice.
            </span>
          </label>
        </div>

        <PrivacyNotice />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={onStartDemo}
            disabled={isBusy}
            className="text-sm font-semibold text-[#800020] hover:underline dark:text-[#F4A7BB]"
          >
            Or skip upload and inspect the Fictional Demo Bill →
          </button>

          <button
            type="submit"
            disabled={isBusy || !selectedFile || !consentChecked}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5C1028] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#800020] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Extract &amp; Review Bill Data</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <DisclaimerBanner compact />
      </form>
    </div>
  );
};
