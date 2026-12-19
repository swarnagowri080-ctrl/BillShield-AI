import React, { useMemo, useState } from 'react';
import {
  FileText,
  Mail,
  PencilLine,
  FilePlus2,
  Receipt,
  AlertTriangle,
  PiggyBank,
  ListChecks,
  ShieldAlert,
  ScanSearch,
  ArrowRight,
} from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import {
  AuditFinding,
  AuditHistoryItem,
  AuditReport,
  FindingStatus,
  UserSettings,
} from '../types/audit';
import { formatCurrency, formatDate, maskIdentifier } from '../utils/formatters';
import { SummaryMetricCard } from '../components/SummaryMetricCard';
import { AuditChart } from '../components/AuditChart';
import {
  FindingFilterKey,
  FindingsFilterBar,
  FindingSortKey,
} from '../components/FindingsFilterBar';
import { FindingsTable } from '../components/FindingsTable';
import { FindingDetailDrawer } from '../components/FindingDetailDrawer';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { EmptyState } from '../components/EmptyState';

interface AuditDashboardPageProps {
  report: AuditReport;
  history: AuditHistoryItem[];
  settings: UserSettings;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onUpdateFindingStatus: (findingId: string, status: FindingStatus) => void;
  onUpdateFindingNotes: (findingId: string, notes: string) => void;
  onOpenFindingPage: (findingId: string) => void;
  onOpenReport: () => void;
  onOpenLetter: () => void;
  onBackToReview: () => void;
  onAuditNewBill: () => void;
  onOpenHistoryItem: (item: AuditHistoryItem) => void;
  onOpenAllHistory: () => void;
}

const SEVERITY_ORDER = { high: 3, medium: 2, low: 1 };

export const AuditDashboardPage: React.FC<AuditDashboardPageProps> = ({
  report,
  history,
  settings,
  searchQuery,
  onSearchChange,
  onUpdateFindingStatus,
  onUpdateFindingNotes,
  onOpenFindingPage,
  onOpenReport,
  onOpenLetter,
  onBackToReview,
  onAuditNewBill,
  onOpenHistoryItem,
  onOpenAllHistory,
}) => {
  const [activeFilter, setActiveFilter] = useState<FindingFilterKey>('all');
  const [sortBy, setSortBy] = useState<FindingSortKey>('amount');
  const [drawerFindingId, setDrawerFindingId] = useState<string | null>(null);

  const counts = useMemo<Record<FindingFilterKey, number>>(() => {
    const f = report.findings;
    return {
      all: f.length,
      high: f.filter((x) => x.severity === 'high').length,
      medium: f.filter((x) => x.severity === 'medium').length,
      low: f.filter((x) => x.severity === 'low').length,
      duplicates: f.filter((x) => x.categoryTag === 'duplicates').length,
      calculation: f.filter((x) => x.categoryTag === 'calculation').length,
      date_issues: f.filter((x) => x.categoryTag === 'date_issues').length,
      package_issues: f.filter((x) => x.categoryTag === 'package_issues').length,
      medicine_consumables: f.filter((x) => x.categoryTag === 'medicine_consumables').length,
      tax_issues: f.filter((x) => x.categoryTag === 'tax_issues').length,
    };
  }, [report.findings]);

  const filteredFindings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = report.findings.filter((item) => {
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'high' && item.severity === 'high') ||
        (activeFilter === 'medium' && item.severity === 'medium') ||
        (activeFilter === 'low' && item.severity === 'low') ||
        item.categoryTag === activeFilter;

      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.ruleName.toLowerCase().includes(q) ||
        item.evidence.some((e) => e.toLowerCase().includes(q));

      return matchesFilter && matchesQuery;
    });

    const lineIndexMap = new Map<string, number>();
    report.bill.lineItems.forEach((li, idx) => lineIndexMap.set(li.id, idx));

    return [...list].sort((a, b) => {
      if (sortBy === 'amount') return b.questionableAmount - a.questionableAmount;
      if (sortBy === 'severity') return SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
      if (sortBy === 'category') return a.categoryTag.localeCompare(b.categoryTag);
      const idxA = a.affectedItemIds[0] ? (lineIndexMap.get(a.affectedItemIds[0]) ?? 999) : 999;
      const idxB = b.affectedItemIds[0] ? (lineIndexMap.get(b.affectedItemIds[0]) ?? 999) : 999;
      return idxA - idxB;
    });
  }, [report.findings, report.bill.lineItems, activeFilter, searchQuery, sortBy]);

  const drawerFinding: AuditFinding | null =
    report.findings.find((f) => f.id === drawerFindingId) ?? null;

  const drawerAffectedLines = drawerFinding
    ? report.bill.lineItems.filter((li) => drawerFinding.affectedItemIds.includes(li.id))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-7">
      {/* Welcome Banner (Soft Blush #F8E9ED) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E9DDE0] bg-[#F8E9ED] p-6 sm:p-8 dark:border-[#4A2532] dark:bg-[#2C131C]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold tracking-wide text-[#800020] dark:text-[#F4A7BB]">
              {report.bill.hospital.name} · Bill No. {report.bill.hospital.billNumber} ·{' '}
              {formatDate(report.bill.hospital.billDate, settings.dateFormat)}
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#5C1028] sm:text-3xl dark:text-[#F8E9ED]">
              Your Bill Audit Is Ready
            </h2>
            <p className="text-sm leading-relaxed text-[#30232A] dark:text-[#E9DDE0]">
              We inspect every line item with deterministic calculation, date-window, duplicate, and package-overlap checks. Safety note: Flags indicate items that may need review—they do not prove billing misconduct.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onAuditNewBill}
                className="inline-flex items-center gap-2 rounded-lg bg-[#800020] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#5C1028] whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>Audit New Bill</span>
              </button>
              <button
                type="button"
                onClick={onOpenLetter}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5C1028] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#800020] whitespace-nowrap"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generate Clarification Letter</span>
              </button>
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#800020] bg-white px-4 py-2.5 text-xs font-semibold text-[#800020] transition-colors hover:bg-[#FAF7F2] whitespace-nowrap dark:bg-[#221118] dark:text-[#F4A7BB]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Printable Report</span>
              </button>
              <button
                type="button"
                onClick={onBackToReview}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DDE0] bg-white px-4 py-2.5 text-xs font-semibold text-[#30232A] transition-colors hover:bg-[#FAF7F2] whitespace-nowrap dark:border-[#4A2532] dark:bg-[#221118] dark:text-[#E9DDE0]"
              >
                <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Bill Data</span>
              </button>
            </div>
          </div>

          {/* Editorial Shield & Ledger Illustration */}
          <div className="hidden md:block shrink-0 w-56 lg:w-72 overflow-hidden rounded-xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#4A2532] dark:bg-[#221118]">
            <ResilientImage
              src="/src/assets/images/dashboard_welcome_shield_1797508840966.jpg"
              alt="Protective burgundy shield beside an itemized hospital billing ledger with verification mark"
              fallbackTitle="Forensic Bill Verification"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6 Summary Metric Cards */}
      <section aria-label="Audit Summary Metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <SummaryMetricCard
          icon={Receipt}
          label="Total Bill Amount"
          value={formatCurrency(report.metrics.totalBilledAmount, settings.currency)}
          subtext={`Analyzed: ${formatCurrency(report.metrics.totalAnalyzedAmount, settings.currency)}`}
          tooltip="Stated gross amount on the bill versus the sum of all extracted itemized rows."
        />
        <SummaryMetricCard
          icon={AlertTriangle}
          label="Potentially Questionable Amount"
          value={formatCurrency(report.metrics.potentiallyQuestionableAmount, settings.currency)}
          subtext="Potential amount requiring clarification"
          tone="amber"
          tooltip="Cumulative value of flagged discrepancies requiring explanation or documentation from the billing desk."
        />
        <SummaryMetricCard
          icon={PiggyBank}
          label="Potential Estimated Savings"
          value={formatCurrency(report.metrics.potentialEstimatedSavings, settings.currency)}
          subtext="Estimate only — not guaranteed"
          tone="teal"
          tooltip="Conservative illustrative estimate (80% of flagged variance). Actual adjustments depend on hospital verification."
        />
        <SummaryMetricCard
          icon={ListChecks}
          label="Flagged Line Items"
          value={String(report.metrics.flaggedLineItemsCount)}
          subtext={`Out of ${report.bill.lineItems.length} rows`}
          tooltip="Count of distinct line items referenced by at least one audit finding."
        />
        <SummaryMetricCard
          icon={ShieldAlert}
          label="High-Priority Findings"
          value={String(report.metrics.highPriorityCount)}
          subtext={`${report.findings.length} total findings`}
          tone={report.metrics.highPriorityCount > 0 ? 'red' : 'default'}
          tooltip="Findings involving exact duplicates, arithmetic mismatches, post-discharge dates, or summary variances."
        />
        <SummaryMetricCard
          icon={ScanSearch}
          label="Extraction Confidence"
          value={`${report.metrics.extractionConfidenceScore}%`}
          subtext="Document parse score"
          tone="teal"
          tooltip="Indicates OCR/data extraction certainty. Review any line item marked below 85%."
        />
      </section>

      {/* Charts & Analytics */}
      <section aria-label="Charts and Analytics">
        <AuditChart
          lineItems={report.bill.lineItems}
          findings={report.findings}
          metrics={report.metrics}
          settings={settings}
        />
      </section>

      {/* Editorial Visual Context Strip */}
      <section aria-label="Verification & Patient Advocacy Highlights" className="grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
        <div className="flex flex-col overflow-hidden rounded-xl border border-[#E9DDE0] bg-white shadow-xs sm:flex-row dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="sm:w-48 md:w-52 shrink-0">
            <ResilientImage
              src="/src/assets/images/forensic_bill_audit_1797508839911.jpg"
              alt="Healthcare finance analyst reviewing printed hospital billing statements alongside financial charts"
              fallbackTitle="Line-by-Line Forensic Review"
              className="h-44 sm:h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <p className="text-xs font-semibold text-[#800020] dark:text-[#F4A7BB]">
                Transparent Methodology
              </p>
              <h3 className="mt-1 font-display text-base font-bold text-[#5C1028] dark:text-[#F8E9ED]">
                Line-by-Line Forensic Verification
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                {report.bill.lineItems.length} billed items checked across arithmetic, stay-date boundaries, tax consistency, and package overlap rules.
              </p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#800020] hover:underline dark:text-[#F4A7BB]"
              >
                <span>Open Printable Audit Report</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-[#E9DDE0] bg-white shadow-xs sm:flex-row dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="sm:w-48 md:w-52 shrink-0">
            <ResilientImage
              src="/src/assets/images/patient_advocate_review_1797508839665.jpg"
              alt="Patient billing advocate calmly reviewing itemized medical bill details with a family member"
              fallbackTitle="Calm Clarification Support"
              className="h-44 sm:h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <p className="text-xs font-semibold text-[#800020] dark:text-[#F4A7BB]">
                Patient &amp; Policyholder Support
              </p>
              <h3 className="mt-1 font-display text-base font-bold text-[#5C1028] dark:text-[#F8E9ED]">
                Constructive Billing Clarification
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                Turn flagged variances into a polite, itemized clarification request with specific questions and supporting voucher prompts.
              </p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={onOpenLetter}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#800020] hover:underline dark:text-[#F4A7BB]"
              >
                <span>Draft Clarification Letter</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Findings Section */}
      <section id="findings-section" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#5C1028] dark:text-[#F8E9ED]">
              Forensic Findings ({filteredFindings.length})
            </h2>
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">
              Expand any row to inspect the deterministic formula, affected bill lines, and questions for the billing desk.
            </p>
          </div>
        </div>

        <FindingsFilterBar
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          counts={counts}
        />

        {filteredFindings.length === 0 ? (
          <EmptyState
            title="No matching findings"
            description="No issues were detected by the enabled checks matching your active filters. This does not guarantee that the bill is error-free."
            actionLabel={activeFilter !== 'all' || searchQuery ? 'Reset Filters' : undefined}
            onAction={() => {
              setActiveFilter('all');
              onSearchChange('');
            }}
          />
        ) : (
          <FindingsTable
            findings={filteredFindings}
            lineItems={report.bill.lineItems}
            settings={settings}
            onSelectDrawer={(id) => setDrawerFindingId(id)}
            onOpenFullPage={onOpenFindingPage}
            onUpdateStatus={onUpdateFindingStatus}
            onUpdateNotes={onUpdateFindingNotes}
          />
        )}
      </section>

      {/* Recent Audits Section */}
      <section aria-label="Recent Audits" className="rounded-xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <div className="flex items-center justify-between border-b border-[#E9DDE0] px-5 py-4 dark:border-[#3D202A]">
          <div>
            <h2 className="font-display text-base font-bold text-[#5C1028] dark:text-[#F8E9ED]">
              Recent Audits
            </h2>
            <p className="text-xs text-[#786B70] dark:text-[#B9A7AD]">
              Locally stored audit snapshots from your browser session
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAllHistory}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#800020] hover:underline dark:text-[#F4A7BB]"
          >
            <span>View All History</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {history.length === 0 ? (
          <div className="p-6 text-xs text-[#786B70] dark:text-[#B9A7AD]">
            No prior saved audits found in local storage yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E9DDE0] bg-[#FAF7F2] text-[#5C1028] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F8E9ED]">
                  <th className="px-5 py-3 font-semibold">Hospital Name</th>
                  <th className="px-4 py-3 font-semibold">Patient / Audit Reference</th>
                  <th className="px-4 py-3 font-semibold text-right">Bill Amount</th>
                  <th className="px-4 py-3 font-semibold">Audit Date</th>
                  <th className="px-4 py-3 font-semibold">Audit Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9DDE0] dark:divide-[#3D202A]">
                {history.slice(0, 5).map((item) => {
                  const patientRef = report.hideSensitiveInfo
                    ? maskIdentifier(item.reportSnapshot.bill.patient.patientId, 3)
                    : item.reportSnapshot.bill.patient.patientId;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[#FAF7F2] dark:hover:bg-[#2C1620]"
                    >
                      <td className="px-5 py-3.5 font-medium text-[#30232A] dark:text-[#F6EFF1]">
                        {item.hospitalName}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#786B70] dark:text-[#B9A7AD]">
                        {item.reportId} · {patientRef}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#5C1028] tabular-nums whitespace-nowrap dark:text-[#F8E9ED]">
                        {formatCurrency(item.totalAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#786B70] tabular-nums whitespace-nowrap dark:text-[#B9A7AD]">
                        {formatDate(item.auditDate.slice(0, 10), settings.dateFormat)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-[#E9DDE0] bg-[#F8E9ED] px-2 py-0.5 text-[11px] font-medium text-[#5C1028] dark:border-[#4A2532] dark:bg-[#3A1723] dark:text-[#F8E9ED]">
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenHistoryItem(item)}
                          className="rounded-lg bg-[#800020] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#5C1028]"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DisclaimerBanner />

      <FindingDetailDrawer
        finding={drawerFinding}
        affectedLines={drawerAffectedLines}
        settings={settings}
        onClose={() => setDrawerFindingId(null)}
        onUpdateStatus={onUpdateFindingStatus}
        onUpdateNotes={onUpdateFindingNotes}
        onOpenFullPage={(id) => {
          setDrawerFindingId(null);
          onOpenFindingPage(id);
        }}
      />
    </div>
  );
};
