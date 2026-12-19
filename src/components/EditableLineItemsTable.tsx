import React, { useMemo, useState } from 'react';
import { Pencil, Trash2, Plus, Check, X, Search } from 'lucide-react';
import { BillCategory, BillLineItem, UserSettings } from '../types/audit';
import { formatCurrency, formatDate, roundCurrency } from '../utils/formatters';

interface EditableLineItemsTableProps {
  lineItems: BillLineItem[];
  settings: UserSettings;
  onUpdateItems: (items: BillLineItem[]) => void;
}

const CATEGORIES: BillCategory[] = [
  'Registration',
  'Room charges',
  'Doctor consultation',
  'Nursing',
  'Laboratory',
  'Radiology',
  'Pharmacy',
  'Consumables',
  'Procedure',
  'Miscellaneous',
];

export const EditableLineItemsTable: React.FC<EditableLineItemsTableProps> = ({
  lineItems,
  settings,
  onUpdateItems,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BillLineItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return lineItems.filter((item) => {
      const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesSearch =
        !q ||
        item.description.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [lineItems, searchTerm, categoryFilter]);

  const startEdit = (item: BillLineItem) => {
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveEdit = () => {
    if (!draft) return;
    if (!draft.description.trim()) return;
    const sanitized: BillLineItem = {
      ...draft,
      quantity: Math.max(0, Number(draft.quantity) || 0),
      unitPrice: roundCurrency(Number(draft.unitPrice) || 0),
      tax: roundCurrency(Number(draft.tax) || 0),
      discount: roundCurrency(Number(draft.discount) || 0),
      lineTotal: roundCurrency(Number(draft.lineTotal) || 0),
    };
    onUpdateItems(lineItems.map((i) => (i.id === sanitized.id ? sanitized : i)));
    setEditingId(null);
    setDraft(null);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(lineItems.filter((i) => i.id !== id));
    if (editingId === id) cancelEdit();
  };

  const handleAddMissing = () => {
    const newId = `LI-${String(lineItems.length + 1).padStart(3, '0')}-${String(Date.now()).slice(-3)}`;
    const today = new Date().toISOString().slice(0, 10);
    const newItem: BillLineItem = {
      id: newId,
      date: lineItems[0]?.date || today,
      category: 'Miscellaneous',
      description: 'New Line Item',
      code: '',
      quantity: 1,
      unitPrice: 0,
      tax: 0,
      discount: 0,
      lineTotal: 0,
      extractionConfidence: 100,
      sourcePage: 1,
    };
    onUpdateItems([...lineItems, newItem]);
    startEdit(newItem);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Extracted Line Items ({lineItems.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Verify quantities, dates, and totals before running the forensic audit.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddMissing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Missing Item</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search description, code, or category..."
            aria-label="Search extracted line items"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter line items by category"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <th className="px-3 py-3 font-semibold">#</th>
              <th className="px-3 py-3 font-semibold">Date</th>
              <th className="px-3 py-3 font-semibold">Category</th>
              <th className="px-3 py-3 font-semibold">Description</th>
              <th className="px-3 py-3 font-semibold">Code</th>
              <th className="px-3 py-3 font-semibold text-right">Qty</th>
              <th className="px-3 py-3 font-semibold text-right">Unit Price</th>
              <th className="px-3 py-3 font-semibold text-right">Tax</th>
              <th className="px-3 py-3 font-semibold text-right">Disc.</th>
              <th className="px-3 py-3 font-semibold text-right">Line Total</th>
              <th className="px-3 py-3 font-semibold text-right">Conf.</th>
              <th className="px-3 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredItems.map((item, idx) => {
              const isEditing = editingId === item.id && draft !== null;
              return (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-3 py-2.5 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                  <td className="px-3 py-2.5 font-mono whitespace-nowrap tabular-nums">
                    {isEditing ? (
                      <input
                        type="date"
                        value={draft.date}
                        onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                        className="w-32 rounded border border-slate-300 px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      formatDate(item.date, settings.dateFormat)
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {isEditing ? (
                      <select
                        value={draft.category}
                        onChange={(e) => setDraft({ ...draft, category: e.target.value as BillCategory })}
                        className="rounded border border-slate-300 px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-slate-700 dark:text-slate-300">{item.category}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 min-w-[210px]">
                    {isEditing ? (
                      <input
                        type="text"
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.description}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-500 whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="text"
                        value={draft.code}
                        onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                        className="w-24 rounded border border-slate-300 px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      item.code || '—'
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {isEditing ? (
                      <input
                        type="number"
                        step="1"
                        value={draft.quantity}
                        onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })}
                        className="w-16 rounded border border-slate-300 px-1.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      item.quantity
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        value={draft.unitPrice}
                        onChange={(e) => setDraft({ ...draft, unitPrice: Number(e.target.value) })}
                        className="w-24 rounded border border-slate-300 px-1.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      formatCurrency(item.unitPrice, settings.currency)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        value={draft.tax}
                        onChange={(e) => setDraft({ ...draft, tax: Number(e.target.value) })}
                        className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      formatCurrency(item.tax, settings.currency)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        value={draft.discount}
                        onChange={(e) => setDraft({ ...draft, discount: Number(e.target.value) })}
                        className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      formatCurrency(item.discount, settings.currency)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap dark:text-white">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        value={draft.lineTotal}
                        onChange={(e) => setDraft({ ...draft, lineTotal: Number(e.target.value) })}
                        className="w-24 rounded border border-slate-300 px-1.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      formatCurrency(item.lineTotal, settings.currency)
                    )}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                      item.extractionConfidence < 88
                        ? 'text-amber-700 dark:text-amber-400 font-semibold'
                        : 'text-teal-700 dark:text-teal-400'
                    }`}
                  >
                    {item.extractionConfidence}%
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {isEditing ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={saveEdit}
                          aria-label="Save line item"
                          className="rounded p-1 text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/50"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          aria-label="Cancel line item edit"
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit ${item.description}`}
                          className="rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete ${item.description}`}
                          className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
        {filteredItems.map((item, idx) => {
          const isEditing = editingId === item.id && draft !== null;
          return (
            <div key={item.id} className="p-4 space-y-2.5">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                      Editing Item #{idx + 1}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="rounded bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <select
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value as BillCategory })}
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={draft.quantity}
                      onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })}
                      placeholder="Qty"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      value={draft.unitPrice}
                      onChange={(e) => setDraft({ ...draft, unitPrice: Number(e.target.value) })}
                      placeholder="Unit Price"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      value={draft.tax}
                      onChange={(e) => setDraft({ ...draft, tax: Number(e.target.value) })}
                      placeholder="Tax"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      value={draft.lineTotal}
                      onChange={(e) => setDraft({ ...draft, lineTotal: Number(e.target.value) })}
                      placeholder="Line Total"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        #{idx + 1} · {formatDate(item.date, settings.dateFormat)} · {item.category}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {item.description}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0 dark:text-white">
                      {formatCurrency(item.lineTotal, settings.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums">
                      Qty {item.quantity} × {formatCurrency(item.unitPrice, settings.currency)} · Tax {formatCurrency(item.tax, settings.currency)} · Conf {item.extractionConfidence}%
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="font-medium text-sky-700 dark:text-sky-400"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="font-medium text-red-700 dark:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
