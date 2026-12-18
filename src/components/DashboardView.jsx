import React from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  MinusCircle,
  PlusCircle,
} from 'lucide-react';
import {
  formatDisplayDate,
  getTodayDateString,
  shiftDateString,
  summarizeTransactions,
} from '../utils/format';
import { exportToExcel, exportToPDF } from '../utils/export';
import SummaryCards from './SummaryCards';
import PaymentBreakdown from './PaymentBreakdown';
import TransactionList from './TransactionList';

export default function DashboardView({
  user,
  selectedDate,
  onSelectDate,
  entries,
  loading,
  onOpenAddModal,
  onEditEntry,
  onDeleteEntry,
}) {
  const today = getTodayDateString();
  const isToday = selectedDate === today;
  const canGoNext = selectedDate < today;
  const summary = summarizeTransactions(entries);
  const displayDate = formatDisplayDate(selectedDate);

  return (
    <div className="space-y-6">
      {/* Top Date Picker & Quick Navigation */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {isToday ? "Today's Overview" : 'Selected Date Overview'}
          </span>
          <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-slate-900">
            {displayDate}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(shiftDateString(selectedDate, -1))}
            aria-label="Previous day"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="relative flex-1 sm:flex-none">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="date"
              aria-label="Select dashboard date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                onSelectDate(val > today ? today : val);
              }}
              className="h-11 w-full sm:w-auto rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => canGoNext && onSelectDate(shiftDateString(selectedDate, 1))}
            aria-label="Next day"
            title={canGoNext ? 'Next day' : 'Cannot select future dates'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDate(today)}
              className="h-11 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 text-sm font-bold text-white cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Big Counter-Friendly Add Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenAddModal('income')}
          className="flex items-center justify-center gap-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white py-4 px-5 text-lg font-extrabold shadow-lg shadow-emerald-600/20 transition cursor-pointer"
        >
          <PlusCircle className="h-6 w-6 shrink-0" />
          + Add Sale (Income)
        </button>

        <button
          type="button"
          onClick={() => onOpenAddModal('expense')}
          className="flex items-center justify-center gap-3 rounded-2xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white py-4 px-5 text-lg font-extrabold shadow-lg shadow-rose-600/20 transition cursor-pointer"
        >
          <MinusCircle className="h-6 w-6 shrink-0" />
          + Add Expense
        </button>
      </div>

      {/* 3 Prominent Summary Cards */}
      <SummaryCards summary={summary} periodSubtitle={isToday ? 'Today' : selectedDate} />

      {/* Sales Breakdown by Payment Mode */}
      <PaymentBreakdown summary={summary} />

      {/* Selected Date Entries + Export */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Entries for {isToday ? 'Today' : displayDate} ({entries.length})
          </h3>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportToExcel({
                  entries,
                  shopName: user?.shopName,
                  periodLabel: selectedDate,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportToPDF({
                  entries,
                  shopName: user?.shopName,
                  periodLabel: selectedDate,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs cursor-pointer"
            >
              <FileText className="h-4 w-4 text-rose-600" />
              PDF
            </button>
          </div>
        </div>

        <TransactionList
          entries={entries}
          loading={loading}
          emptyTitle={`No entries recorded for ${isToday ? 'today' : displayDate}`}
          onEdit={onEditEntry}
          onDelete={onDeleteEntry}
        />
      </div>
    </div>
  );
}
