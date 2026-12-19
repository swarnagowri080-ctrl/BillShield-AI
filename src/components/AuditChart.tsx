import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AuditFinding, AuditMetrics, BillLineItem, UserSettings } from '../types/audit';
import { formatCurrency, roundCurrency } from '../utils/formatters';

interface AuditChartProps {
  lineItems: BillLineItem[];
  findings: AuditFinding[];
  metrics: AuditMetrics;
  settings: UserSettings;
}

const BURGUNDY_PALETTE = [
  '#800020', // Primary Burgundy
  '#5C1028', // Deep Burgundy
  '#A33A5B', // Secondary Burgundy
  '#C87591', // Rose
  '#EAC5D0', // Blush
  '#D8A2B4', // Muted Rose
  '#F1E9DF', // Light Beige / Cream
];

export const AuditChart: React.FC<AuditChartProps> = ({
  lineItems,
  findings,
  metrics,
  settings,
}) => {
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    lineItems.forEach((item) => {
      map.set(item.category, roundCurrency((map.get(item.category) ?? 0) + item.lineTotal));
    });
    return Array.from(map.entries())
      .map(([name, amount]) => ({
        name,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [lineItems]);

  const severityData = useMemo(
    () => [
      {
        name: 'High Risk',
        count: findings.filter((f) => f.severity === 'high').length,
        color: '#800020',
      },
      {
        name: 'Medium Risk',
        count: findings.filter((f) => f.severity === 'medium').length,
        color: '#A33A5B',
      },
      {
        name: 'Low Risk',
        count: findings.filter((f) => f.severity === 'low').length,
        color: '#C87591',
      },
    ],
    [findings]
  );

  const comparisonData = useMemo(() => {
    const unflaggedPortion = Math.max(
      0,
      roundCurrency(metrics.totalBilledAmount - metrics.potentiallyQuestionableAmount)
    );
    return [
      { name: 'Total Billed', amount: metrics.totalBilledAmount, color: '#5C1028' },
      { name: 'Unflagged Share', amount: unflaggedPortion, color: '#C87591' },
      { name: 'Questionable', amount: metrics.potentiallyQuestionableAmount, color: '#800020' },
    ];
  }, [metrics]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Chart 1: Charges by Category - Donut Chart */}
      <div className="rounded-xl border border-[#E9DDE0] bg-white p-5 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <h3 className="font-display text-sm font-bold text-[#5C1028] dark:text-[#F8E9ED]">
          Charges by Category
        </h3>
        <p className="mt-0.5 text-xs text-[#786B70] dark:text-[#B9A7AD]">
          Distribution of billed line totals
        </p>
        {categoryData.length === 0 ? (
          <div className="mt-4 flex h-60 items-center justify-center text-xs text-[#786B70]">
            No line items available.
          </div>
        ) : (
          <div className="mt-4 flex flex-col justify-between">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={70}
                    paddingAngle={2}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={BURGUNDY_PALETTE[idx % BURGUNDY_PALETTE.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => formatCurrency(Number(val) || 0, settings.currency)}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E9DDE0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#30232A',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
              {categoryData.slice(0, 6).map((entry, idx) => (
                <div key={entry.name} className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 truncate text-[#30232A] dark:text-[#E9DDE0]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-xs"
                      style={{
                        backgroundColor: BURGUNDY_PALETTE[idx % BURGUNDY_PALETTE.length],
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{entry.name}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chart 2: Findings by Severity - Bar Chart */}
      <div className="rounded-xl border border-[#E9DDE0] bg-white p-5 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <h3 className="font-display text-sm font-bold text-[#5C1028] dark:text-[#F8E9ED]">
          Findings by Severity
        </h3>
        <p className="mt-0.5 text-xs text-[#786B70] dark:text-[#B9A7AD]">
          Count of flagged items by priority
        </p>
        <div className="mt-4 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={severityData} margin={{ top: 12, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9DDE0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#786B70' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#786B70' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E9DDE0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#30232A',
                }}
              />
              <Bar dataKey="count" name="Findings" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {severityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Billed vs Questionable Amount - Comparison Chart */}
      <div className="rounded-xl border border-[#E9DDE0] bg-white p-5 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
        <h3 className="font-display text-sm font-bold text-[#5C1028] dark:text-[#F8E9ED]">
          Billed vs. Questionable Amount
        </h3>
        <p className="mt-0.5 text-xs text-[#786B70] dark:text-[#B9A7AD]">
          Proportion of total statement requiring review
        </p>
        <div className="mt-4 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 12, right: 10, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9DDE0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#786B70' }} />
              <YAxis tick={{ fontSize: 11, fill: '#786B70' }} width={58} />
              <Tooltip
                formatter={(val: unknown) => formatCurrency(Number(val) || 0, settings.currency)}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E9DDE0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#30232A',
                }}
              />
              <Bar dataKey="amount" name="Amount" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {comparisonData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
