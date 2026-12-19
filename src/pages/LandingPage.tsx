import React, { useState } from 'react';
import {
  Copy,
  Calculator,
  FileSpreadsheet,
  BedDouble,
  Pill,
  CalendarX,
  Layers,
  Stethoscope,
  Percent,
  PackageCheck,
  HelpCircle,
  Scale,
  ChevronDown,
  Lock,
  ArrowRight,
  PlayCircle,
} from 'lucide-react';
import { Hero } from '../components/Hero';
import { FeatureCard } from '../components/FeatureCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ResilientImage } from '../components/ResilientImage';
import { AppView } from '../types/audit';

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
  onStartDemo: () => void;
}

const AUDIT_CHECKS = [
  {
    icon: Copy,
    title: 'Duplicate line items',
    description: 'Detects identical descriptions, dates, quantities, and amounts billed more than once.',
  },
  {
    icon: Calculator,
    title: 'Quantity and unit-price mismatches',
    description: 'Verifies that quantity × unit price + tax − discount matches the stated line total.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Subtotal and total calculation errors',
    description: 'Reconciles the sum of all extracted line items against the gross bill total.',
  },
  {
    icon: BedDouble,
    title: 'Room-rent inconsistencies',
    description: 'Checks whether billed room days align with inpatient admission and discharge dates.',
  },
  {
    icon: Pill,
    title: 'Medicine and consumable anomalies',
    description: 'Highlights unusually high unit quantities compared with typical items on the bill.',
  },
  {
    icon: CalendarX,
    title: 'Charges after discharge',
    description: 'Flags services or diagnostics dated before admission or after discharge.',
  },
  {
    icon: Layers,
    title: 'Unbundled service charges',
    description: 'Spots routine theatre or monitoring charges billed separately alongside procedures.',
  },
  {
    icon: Stethoscope,
    title: 'Repeated professional fees',
    description: 'Identifies multiple specialist consultation fees billed on the same calendar date.',
  },
  {
    icon: Percent,
    title: 'Taxes on potentially exempt items',
    description: 'Detects inconsistent tax percentages across similar items in the same category.',
  },
  {
    icon: PackageCheck,
    title: 'Package inclusions charged separately',
    description: 'Checks whether consumables or theatre fees overlap a declared surgical package.',
  },
  {
    icon: HelpCircle,
    title: 'Unsupported miscellaneous fees',
    description: 'Flags vague administrative, sundry, or miscellaneous charges above your threshold.',
  },
  {
    icon: Scale,
    title: 'Insurance and patient-share inconsistencies',
    description: 'Reconciles gross bill, discounts, insurer share, and advance against patient payable.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01.',
    title: 'Upload your bill',
    description:
      'Drag and drop a PDF, JPG, or PNG hospital statement, or explore the fictional demo bill immediately without uploading any personal file.',
  },
  {
    num: '02.',
    title: 'Review extracted details',
    description:
      'Inspect and edit patient stay dates, hospital metadata, summary totals, and every itemized charge before running checks.',
  },
  {
    num: '03.',
    title: 'Run the forensic audit',
    description:
      'Transparent deterministic rules inspect duplicates, line math, stay-date boundaries, tax consistency, and package overlaps.',
  },
  {
    num: '04.',
    title: 'Understand and export findings',
    description:
      'Review plain-language explanations, print or save an audit report, and generate a polite clarification letter for the billing desk.',
  },
];

const FAQS = [
  {
    q: 'Does a flagged item mean the hospital committed fraud?',
    a: 'No. Flags indicate potential discrepancies, clerical errors, or items that simply require clarification from the hospital billing team. Clinical necessity, local tax classifications, and signed package exclusions determine whether a charge is valid.',
  },
  {
    q: 'Is my hospital bill uploaded to external servers?',
    a: 'No. In this prototype, files are not transmitted to external servers. Extraction is simulated locally and audit data is stored only in your browser localStorage unless you clear it.',
  },
  {
    q: 'Why does BillShield AI ask me to review extracted data first?',
    a: 'Printed hospital bills vary widely in layout and scan quality. Reviewing and correcting dates, quantities, and line totals ensures that every calculation check runs on accurate numbers.',
  },
  {
    q: 'Does BillShield AI compare charges against government or market tariffs?',
    a: 'No. Unless a verified external tariff database is connected, BillShield AI explicitly marks external price comparisons as unavailable rather than inventing market rates.',
  },
  {
    q: 'Can I use the clarification letter with my insurer or hospital?',
    a: 'Yes. The generated letter uses a polite, non-accusatory tone requesting itemized explanations, supporting vouchers, and a corrected statement if any clerical adjustment is needed.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onStartDemo }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div>
      <Hero onAuditClick={() => onNavigate('upload')} onTryDemo={onStartDemo} />

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            How It Works
          </h2>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            Four structured steps from statement upload to a clear clarification request.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-[#E9DDE0] bg-white p-6 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]"
            >
              <span className="font-mono text-sm font-semibold text-[#800020] dark:text-[#F4A7BB]">
                {step.num}
              </span>
              <h3 className="mt-2 font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Editorial Visual Showcase */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ResilientImage
                src="/src/assets/images/landing_hospital_billing_1797512177289.jpg"
                alt="Sunlit hospital patient resource and billing support lounge with warm oak desks and burgundy seating"
                fallbackTitle="Patient Billing Resource Center"
                className="aspect-[16/9] w-full object-cover lg:h-full"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-5">
              <p className="text-xs font-semibold text-[#800020] dark:text-[#F4A7BB]">
                Designed for Families, Advocates &amp; Billing Teams
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-[#5C1028] dark:text-[#F8E9ED]">
                Clear Answers Before Final Settlement
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#786B70] dark:text-[#D5C5CA]">
                Long inpatient bills can combine room charges, pharmacy dispensations, diagnostic codes, and package exclusions across dozens of pages. BillShield AI organizes every line item and surfaces exact formulas so you can ask calm, factual questions.
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={onStartDemo}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#5C1028] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#800020]"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Walk Through Demo Audit</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Check */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                What We Check
              </h2>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                Every rule uses transparent, verifiable math and plain-language explanations—never black-box accusations.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-400 whitespace-nowrap shrink-0"
            >
              <span>See all checks on Demo Bill</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIT_CHECKS.map((item) => (
              <FeatureCard
                key={item.title}
                icon={item.icon}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Trust */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#E9DDE0] bg-white p-8 sm:p-10 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#800020] dark:text-[#F4A7BB]">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Privacy &amp; Safety Architecture</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#5C1028] dark:text-[#F8E9ED]">
                Built for Clarity, Consent, and Responsible Review
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#786B70] dark:text-[#D5C5CA]">
                This educational prototype runs locally in your browser without transmitting uploaded hospital documents to external servers. Sensitive identifiers such as patient names, UHIDs, and claim numbers are masked by default in report previews, with a quick toggle when you need to export for personal review.
              </p>
              <div className="mt-5">
                <DisclaimerBanner compact />
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="rounded-lg border border-[#800020] bg-white px-5 py-2.5 text-sm font-semibold text-[#800020] hover:bg-[#F8E9ED] dark:bg-[#160C10] dark:text-[#F4A7BB]"
                >
                  Read Full Privacy Details
                </button>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[#E9DDE0] bg-[#FAF7F2] dark:border-[#3D202A] dark:bg-[#160C10]">
                <ResilientImage
                  src="/src/assets/images/privacy_vault_shield_1797512177227.jpg"
                  alt="Matte burgundy padlock and frosted protective shield beside medical billing folders"
                  fallbackTitle="Local-First Privacy Protection"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#4A2532] bg-[#5C1028] px-6 py-10 text-center text-white sm:px-12">
          <h2 className="font-display text-2xl font-bold sm:text-3xl text-balance">
            Ready to Review a Hospital Bill Line by Line?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#F8E9ED]/90">
            Start with the fictional demo bill to explore all 12 audit checks, or upload your own PDF, JPG, or PNG statement for local prototype review.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#800020] px-6 py-3 text-sm font-semibold text-white ring-1 ring-[#F8E9ED]/25 hover:bg-[#A33A5B]"
            >
              <span>Audit My Bill</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-2 rounded-lg border border-[#F8E9ED]/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Try Demo Bill</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
