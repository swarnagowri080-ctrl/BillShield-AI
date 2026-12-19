import React, { useState } from 'react';
import { ChevronDown, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { AuditFinding, BillLineItem, FindingStatus, UserSettings } from '../types/audit';
import { formatCurrency } from '../utils/formatters';
import { RiskBadge } from './RiskBadge';
import { ConfidenceBadge } from './ConfidenceBadge';
import { CalculationBreakdown } from './CalculationBreakdown';

interface FindingsTableProps {
  findings: AuditFinding[];
  lineItems: BillLineItem[];
  settings: UserSettings;
  onSelectDrawer: (findingId: string) => void;
  onOpenFullPage: (findingId: string) => void;
  onUpdateStatus: (findingId: string, status: FindingStatus) => void;
  onUpdateNotes: (findingId: string, notes: string) => void;
}

const STATUS_LABELS: Record<FindingStatus, string> = {
  open: 'Open for review',
  reviewed: 'Reviewed',
  accepted: 'Accepted charge',
  needs_clarification: 'Needs clarification',
};

const CATEGORY_LABELS: Record<AuditFinding['categoryTag'], string> = {
  duplicates: 'Duplicates',
  calculation: 'Calculation',
  date_issues: 'Date Issues',
  package_issues: 'Package Overlap',
  medicine_consumables: 'Medicine & Consumables',
  tax_issues: 'Tax Treatment',
  professional_fees: 'Professional Fees',
  miscellaneous: 'Miscellaneous',
};

export const FindingsTable: React.FC<FindingsTableProps> = ({
  findings,
  lineItems,
  settings,
  onSelectDrawer,
  onOpenFullPage,
  onUpdateStatus,
  onUpdateNotes,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="rounded-xl border border-[#E9DDE0] bg-white shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E9DDE0] bg-[#FAF7F2] text-[#5C1028] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F8E9ED]">
              <th className="px-4 py-3.5 font-semibold">Description</th>
              <th className="px-4 py-3.5 font-semibold">Category</th>
              <th className="px-4 py-3.5 font-semibold text-right">Billed Amount</th>
              <th className="px-4 py-3.5 font-semibold text-right">Reference Amount</th>
              <th className="px-4 py-3.5 font-semibold text-right">Difference</th>
              <th className="px-4 py-3.5 font-semibold">Severity</th>
              <th className="px-4 py-3.5 font-semibold">Recommended Action</th>
              <th className="px-4 py-3.5 font-semibold text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E9DDE0] dark:divide-[#3D202A]">
            {findings.map((finding) => {
              const isExpanded = expandedId === finding.id;
              const affectedLines = lineItems.filter((li) => finding.affectedItemIds.includes(li.id));

              return (
                <React.Fragment key={finding.id}>
                  <tr className="transition-colors hover:bg-[#FAF7F2]/80 dark:hover:bg-[#2C1620]">
                    <td className="px-4 py-3.5 align-top max-w-xs">
                      <button
                        type="button"
                        onClick={() => toggleExpand(finding.id)}
                        className="text-left font-display text-sm font-semibold text-[#30232A] hover:text-[#800020] dark:text-[#F6EFF1] dark:hover:text-[#F4A7BB]"
                      >
                        {finding.title}
                      </button>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                        {finding.description}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#786B70] dark:text-[#B9A7AD]">
                        <ConfidenceBadge
                          confidence={finding.confidence}
                          score={finding.confidenceScore}
                          displayMode={settings.confidenceDisplay}
                        />
                        <span aria-hidden="true">·</span>
                        <span>{STATUS_LABELS[finding.status]}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap font-medium text-[#5C1028] dark:text-[#E9DDE0]">
                      {CATEGORY_LABELS[finding.categoryTag]}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono text-[#30232A] tabular-nums whitespace-nowrap dark:text-[#E9DDE0]">
                      {formatCurrency(finding.billedAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono text-[#786B70] tabular-nums whitespace-nowrap dark:text-[#B9A7AD]">
                      {formatCurrency(finding.calculation.expectedValue, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono font-bold text-[#800020] tabular-nums whitespace-nowrap dark:text-[#F4A7BB]">
                      {formatCurrency(finding.questionableAmount, settings.currency)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <RiskBadge severity={finding.status === 'accepted' ? 'verified' : finding.severity} />
                    </td>
                    <td className="px-4 py-3.5 align-top max-w-xs text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                      {finding.recommendedAction}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleExpand(finding.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#800020]/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#800020] hover:bg-[#F8E9ED] dark:border-[#A33A5B] dark:bg-[#221118] dark:text-[#F4A7BB]"
                        >
                          <span>{isExpanded ? 'Hide' : 'Details'}</span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectDrawer(finding.id)}
                          title="Open quick panel"
                          className="rounded-lg border border-[#E9DDE0] bg-white p-1.5 text-[#5C1028] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#221118] dark:text-[#F8E9ED]"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenFullPage(finding.id)}
                          title="Open full finding page"
                          className="rounded-lg bg-[#5C1028] p-1.5 text-white hover:bg-[#800020]"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[#FAF7F2] dark:bg-[#160C10]">
                      <td colSpan={8} className="px-6 py-5">
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                          <div className="lg:col-span-7 space-y-4">
                            <CalculationBreakdown calculation={finding.calculation} settings={settings} />

                            {affectedLines.length > 0 && (
                              <div>
                                <p className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                                  Related Bill Lines
                                </p>
                                <div className="mt-1.5 space-y-1.5">
                                  {affectedLines.map((li) => (
                                    <div
                                      key={li.id}
                                      className="flex justify-between rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 text-xs dark:border-[#3D202A] dark:bg-[#221118]"
                                    >
                                      <span>
                                        {li.id} · {li.date} · {li.description}
                                      </span>
                                      <span className="font-mono font-semibold tabular-nums">
                                        {formatCurrency(li.lineTotal, settings.currency)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="lg:col-span-5 space-y-4">
                            <div className="rounded-xl border border-[#E9DDE0] bg-white p-4 dark:border-[#3D202A] dark:bg-[#221118]">
                              <p className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                                Information to Request from Hospital
                              </p>
                              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#786B70] dark:text-[#E9DDE0]">
                                {finding.questionsToAsk.map((q) => (
                                  <li key={q}>{q}</li>
                                ))}
                              </ul>

                              <div className="mt-4">
                                <p className="text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
                                  Status
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {(['reviewed', 'accepted', 'needs_clarification'] as FindingStatus[]).map(
                                    (st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => onUpdateStatus(finding.id, st)}
                                        className={`rounded-lg px-2.5 py-1 text-xs font-medium border ${
                                          finding.status === st
                                            ? 'border-[#800020] bg-[#800020] text-white'
                                            : 'border-[#E9DDE0] bg-white text-[#30232A] hover:bg-[#F8E9ED] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#E9DDE0]'
                                        }`}
                                      >
                                        {STATUS_LABELS[st]}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>

                              <div className="mt-4">
                                <label
                                  htmlFor={`notes-${finding.id}`}
                                  className="block text-xs font-semibold text-[#5C1028] dark:text-[#F8E9ED]"
                                >
                                  User Notes
                                </label>
                                <textarea
                                  id={`notes-${finding.id}`}
                                  rows={2}
                                  value={finding.userNotes}
                                  onChange={(e) => onUpdateNotes(finding.id, e.target.value)}
                                  placeholder="Add personal review notes..."
                                  className="mt-1.5 w-full rounded-lg border border-[#E9DDE0] bg-white p-2 text-xs text-[#30232A] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]"
                                />
                              </div>

                              <div className="mt-3 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => onOpenFullPage(finding.id)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#800020] hover:underline dark:text-[#F4A7BB]"
                                >
                                  <span>Open focused finding view</span>
                                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="divide-y divide-[#E9DDE0] lg:hidden dark:divide-[#3D202A]">
        {findings.map((finding) => (
          <div key={finding.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <RiskBadge severity={finding.status === 'accepted' ? 'verified' : finding.severity} />
              <span className="font-mono text-sm font-bold text-[#800020] tabular-nums dark:text-[#F4A7BB]">
                Diff: {formatCurrency(finding.questionableAmount, settings.currency)}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#786B70] dark:text-[#B9A7AD]">
                {CATEGORY_LABELS[finding.categoryTag]} · Billed {formatCurrency(finding.billedAmount, settings.currency)} · Ref {formatCurrency(finding.calculation.expectedValue, settings.currency)}
              </p>
              <h3 className="mt-0.5 font-display text-sm font-semibold text-[#30232A] dark:text-white">
                {finding.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#786B70] dark:text-[#B9A7AD]">
                {finding.recommendedAction}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <ConfidenceBadge
                confidence={finding.confidence}
                score={finding.confidenceScore}
                displayMode={settings.confidenceDisplay}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDrawer(finding.id)}
                  className="rounded-lg border border-[#800020] bg-white px-3 py-1.5 font-semibold text-[#800020] hover:bg-[#F8E9ED] dark:bg-[#221118] dark:text-[#F4A7BB]"
                >
                  Quick Inspect
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFullPage(finding.id)}
                  className="rounded-lg bg-[#5C1028] px-3 py-1.5 font-semibold text-white hover:bg-[#800020]"
                >
                  Open Detail
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
