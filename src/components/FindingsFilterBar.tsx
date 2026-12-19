import React from 'react';
import { Search, ArrowUpDown } from 'lucide-react';

export type FindingFilterKey =
  | 'all'
  | 'high'
  | 'medium'
  | 'low'
  | 'duplicates'
  | 'calculation'
  | 'date_issues'
  | 'package_issues'
  | 'medicine_consumables'
  | 'tax_issues';

export type FindingSortKey = 'amount' | 'severity' | 'category' | 'bill_order';

interface FindingsFilterBarProps {
  activeFilter: FindingFilterKey;
  onFilterChange: (key: FindingFilterKey) => void;
  sortBy: FindingSortKey;
  onSortChange: (sort: FindingSortKey) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  counts: Record<FindingFilterKey, number>;
}

const FILTER_OPTIONS: { key: FindingFilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'high', label: 'High priority' },
  { key: 'medium', label: 'Medium priority' },
  { key: 'low', label: 'Low priority' },
  { key: 'duplicates', label: 'Duplicates' },
  { key: 'calculation', label: 'Calculation issues' },
  { key: 'date_issues', label: 'Date issues' },
  { key: 'package_issues', label: 'Package issues' },
  { key: 'medicine_consumables', label: 'Medicine & consumables' },
  { key: 'tax_issues', label: 'Tax issues' },
];

export const FindingsFilterBar: React.FC<FindingsFilterBarProps> = ({
  activeFilter,
  onFilterChange,
  sortBy,
  onSortChange,
  searchQuery,
  onSearchChange,
  counts,
}) => {
  return (
    <div className="space-y-3 rounded-xl border border-[#E9DDE0] bg-white p-4 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#786B70]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter findings by description, rule, or evidence..."
            aria-label="Search audit findings"
            className="w-full rounded-lg border border-[#E9DDE0] bg-white py-2 pl-9 pr-3 text-sm text-[#30232A] placeholder:text-[#786B70] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ArrowUpDown className="h-4 w-4 text-[#786B70]" aria-hidden="true" />
          <label htmlFor="findings-sort" className="text-xs font-medium text-[#786B70] dark:text-[#B9A7AD]">
            Sort by
          </label>
          <select
            id="findings-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as FindingSortKey)}
            className="rounded-lg border border-[#E9DDE0] bg-white px-3 py-1.5 text-xs font-medium text-[#30232A] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]"
          >
            <option value="amount">Highest amount</option>
            <option value="severity">Highest severity</option>
            <option value="category">Category</option>
            <option value="bill_order">Bill order</option>
          </select>
        </div>
      </div>

      {/* Interactive Filter Buttons */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter findings">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onFilterChange(opt.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                isActive
                  ? 'bg-[#800020] text-white'
                  : 'border border-[#E9DDE0] bg-[#FAF7F2] text-[#30232A] hover:bg-[#F8E9ED] hover:text-[#5C1028] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#E9DDE0] dark:hover:bg-[#3A1723]'
              }`}
            >
              {opt.label} ({counts[opt.key] ?? 0})
            </button>
          );
        })}
      </div>
    </div>
  );
};
