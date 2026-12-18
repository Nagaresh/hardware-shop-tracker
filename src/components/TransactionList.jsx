import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import { formatDisplayTime, formatINR, formatShortDate } from '../utils/format';

function ModeBadge({ mode }) {
  const styles =
    mode === 'UPI'
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : mode === 'Card'
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {mode || 'Cash'}
    </span>
  );
}

export default function TransactionList({
  entries,
  loading,
  emptyTitle = 'No entries recorded yet',
  emptySubtitle = 'Tap "+ Add Sale (Income)" or "+ Add Expense" to record your first entry.',
  onEdit,
  onDelete,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function handleConfirmDelete(entry) {
    setDeletingId(entry.id);
    try {
      await onDelete(entry);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500">
        Loading entries...
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ClipboardList className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-base font-bold text-slate-800">{emptyTitle}</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">{emptySubtitle}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900 text-slate-200 text-xs font-bold uppercase tracking-wider">
              <th className="py-3.5 px-4">Date &amp; Time</th>
              <th className="py-3.5 px-4">Type</th>
              <th className="py-3.5 px-4">Description</th>
              <th className="py-3.5 px-4">Mode</th>
              <th className="py-3.5 px-4 text-right">Amount</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {entries.map((entry) => {
              const isIncome = entry.type === 'income';
              const isConfirming = confirmDeleteId === entry.id;
              const fallbackDesc = isIncome ? 'Counter Sale' : 'General Expense';

              return (
                <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-800">
                      {formatShortDate(entry.entry_date)}
                    </div>
                    <div className="text-xs text-slate-400">
                      {formatDisplayTime(entry.created_at)}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        isIncome
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      )}
                      {isIncome ? 'Income' : 'Expense'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-800 max-w-xs truncate">
                    {entry.description || (
                      <span className="text-slate-400 italic">{fallbackDesc}</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <ModeBadge mode={entry.payment_mode} />
                  </td>

                  <td
                    className={`py-3.5 px-4 whitespace-nowrap text-right font-extrabold text-base tabular-nums ${
                      isIncome ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatINR(entry.amount * (isIncome ? 1 : -1), { showSign: true })}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === entry.id}
                          onClick={() => handleConfirmDelete(entry)}
                          className="rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          {deletingId === entry.id ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg bg-slate-200 hover:bg-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          aria-label="Edit entry"
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label="Delete entry"
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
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
      <div className="md:hidden divide-y divide-slate-200">
        {entries.map((entry) => {
          const isIncome = entry.type === 'income';
          const isConfirming = confirmDeleteId === entry.id;
          const fallbackDesc = isIncome ? 'Counter Sale' : 'General Expense';

          return (
            <div key={entry.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        isIncome
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="h-3 w-3" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3" />
                      )}
                      {isIncome ? 'Income' : 'Expense'}
                    </span>
                    <ModeBadge mode={entry.payment_mode} />
                  </div>

                  <p className="mt-1.5 text-base font-bold text-slate-900 break-words">
                    {entry.description || (
                      <span className="text-slate-400 italic font-medium">{fallbackDesc}</span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatShortDate(entry.entry_date)} &bull;{' '}
                    {formatDisplayTime(entry.created_at)}
                  </p>
                </div>

                <p
                  className={`shrink-0 text-lg font-extrabold tabular-nums ${
                    isIncome ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatINR(entry.amount * (isIncome ? 1 : -1), { showSign: true })}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {isConfirming ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === entry.id}
                      onClick={() => handleConfirmDelete(entry)}
                      className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      {deletingId === entry.id ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
