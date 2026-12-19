import React from 'react';
import { ArrowRight, PlayCircle, ShieldCheck } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface HeroProps {
  onAuditClick: () => void;
  onTryDemo: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onAuditClick, onTryDemo }) => {
  return (
    <section className="relative overflow-hidden border-b border-[#E9DDE0] bg-[#FAF7F2] dark:border-[#3D202A] dark:bg-[#160C10]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
          {/* Left column: Value proposition */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-[#800020] dark:text-[#F4A7BB]">
              Healthcare Billing Verification · Educational Prototype
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#5C1028] sm:text-5xl text-balance dark:text-[#F8E9ED] leading-[1.12]">
              Find Potential Errors Hidden in Your Hospital Bill
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#786B70] sm:text-lg dark:text-[#D5C5CA]">
              Upload a hospital bill and receive a clear, line-by-line forensic review of duplicate charges, calculation errors, unusual fees, and other items that may need clarification.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onAuditClick}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5C1028] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#800020] whitespace-nowrap shrink-0"
              >
                <span>Audit My Bill</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onTryDemo}
                className="inline-flex items-center gap-2 rounded-lg border border-[#800020] bg-white px-5 py-3 text-sm font-semibold text-[#800020] transition-colors hover:bg-[#F8E9ED] dark:bg-[#221118] dark:text-[#F4A7BB] dark:hover:bg-[#3A1723] whitespace-nowrap shrink-0"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                <span>Try Demo Bill</span>
              </button>
            </div>

            <div className="mt-6 flex items-center gap-2.5 text-sm text-[#786B70] dark:text-[#B9A7AD]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
              <span>Private by design. Your information is not shared or sold.</span>
            </div>
          </div>

          {/* Right column: Project Hero Visual */}
          <div className="flex items-stretch lg:col-span-6">
            <div className="w-full overflow-hidden rounded-2xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
              <ResilientImage
                src="/src/assets/images/hero_billshield_audit_1797524343113.jpg"
                alt="Hospital billing statements arranged beside a laptop displaying claims analysis charts, magnifying glass, and burgundy shield emblem on an oak desk"
                fallbackTitle="BillShield AI Forensic Audit Workspace"
                className="aspect-[4/3] w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column demonstration capability strip */}
        <div className="mt-12 grid grid-cols-1 gap-4 border-t border-[#E9DDE0] pt-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#3D202A]">
          <div className="rounded-lg border border-[#E9DDE0] bg-white px-4 py-3.5 dark:border-[#3D202A] dark:bg-[#221118]">
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Rule Engine Scope (Demo)</p>
            <p className="mt-1 font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              12 audit checks
            </p>
          </div>
          <div className="rounded-lg border border-[#E9DDE0] bg-white px-4 py-3.5 dark:border-[#3D202A] dark:bg-[#221118]">
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Granularity</p>
            <p className="mt-1 font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Line-by-line analysis
            </p>
          </div>
          <div className="rounded-lg border border-[#E9DDE0] bg-white px-4 py-3.5 dark:border-[#3D202A] dark:bg-[#221118]">
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Upload Formats</p>
            <p className="mt-1 font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              PDF, JPG and PNG support
            </p>
          </div>
          <div className="rounded-lg border border-[#E9DDE0] bg-white px-4 py-3.5 dark:border-[#3D202A] dark:bg-[#221118]">
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">Clarity Standard</p>
            <p className="mt-1 font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Results explained in plain language
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
