import React, { useState } from 'react';
import { FolderOpen, Pencil, Trash2, Download, Check, X, PlayCircle } from 'lucide-react';
import { AuditHistoryItem, UserSettings } from '../types/audit';
import { formatCurrency, formatDate } from '../utils/formatters';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { EmptyState } from '../components/EmptyState';

interface AuditHistoryPageProps {
  history: AuditHistoryItem[];
  settings: UserSettings;
  onOpenAudit: (item: AuditHistoryItem) => void;
  onDownloadReport: (item: AuditHistoryItem) => void;
  onRenameAudit: (id: string, newTitle: string) => void;
  onDeleteAudit: (id: string) => void;
  onStartDemo: () => void;
}

export const AuditHistoryPage: React.FC<AuditHistoryPageProps> = ({
  history,
  settings,
  onOpenAudit,
  onDownloadReport,
  onRenameAudit,
  onDeleteAudit,
  onStartDemo,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const startRename = (item: AuditHistoryItem) => {
    setEditingId(item.id);
    setDraftTitle(item.title);
  };

  const commitRename = () => {
    if (editingId && draftTitle.trim()) {
      onRenameAudit(editingId, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Local Audit History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stored strictly in your browser&apos;s localStorage for prototype convenience (not synced to cloud servers).
          </p>
        </div>

        <button
          type="button"
          onClick={onStartDemo}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap shrink-0"
        >
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
          <span>Run New Demo Audit</span>
        </button>
      </div>

      {history.length === 0 ? (
        <EmptyState
          title="No saved audits in local browser storage"
          description="Audits you run in this prototype are saved locally so you can reopen, rename, or export them later."
          actionLabel="Try Demo Bill Now"
          onAction={onStartDemo}
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-4 py-3 font-semibold">Report ID &amp; Label</th>
                  <th className="px-4 py-3 font-semibold">Hospital</th>
                  <th className="px-4 py-3 font-semibold">Bill Date</th>
                  <th className="px-4 py-3 font-semibold">Audit Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Total Amount</th>
                  <th className="px-4 py-3 font-semibold text-right">Flagged Amount</th>
                  <th className="px-4 py-3 font-semibold text-right">Findings</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {history.map((item) => {
                  const isRenaming = editingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={draftTitle}
                              onChange={(e) => setDraftTitle(e.target.value)}
                              className="w-48 rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                            />
                            <button
                              type="button"
                              onClick={commitRename}
                              aria-label="Save name"
                              className="text-teal-700 dark:text-teal-400"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel rename"
                              className="text-slate-500"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div>
                            <button
                              type="button"
                              onClick={() => onOpenAudit(item)}
                              className="font-display text-sm font-semibold text-slate-900 hover:text-sky-700 text-left dark:text-white dark:hover:text-sky-400"
                            >
                              {item.title}
                            </button>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {item.reportId}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        {item.hospitalName}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums whitespace-nowrap">
                        {formatDate(item.billDate, settings.dateFormat)}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums whitespace-nowrap">
                        {formatDate(item.auditDate.slice(0, 10), settings.dateFormat)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatCurrency(item.totalAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-amber-700 tabular-nums whitespace-nowrap dark:text-amber-400">
                        {formatCurrency(item.flaggedAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {item.findingsCount}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {item.status}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenAudit(item)}
                            title="Open audit"
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadReport(item)}
                            title="Open printable report"
                            className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startRename(item)}
                            title="Rename audit"
                            className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(item.id)}
                            title="Delete audit"
                            className="rounded border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-800 dark:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={deleteTargetId !== null}
        title="Delete saved local audit?"
        description="This permanently removes the audit snapshot from your browser's localStorage. This action cannot be undone."
        confirmLabel="Delete Audit"
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) onDeleteAudit(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
};
