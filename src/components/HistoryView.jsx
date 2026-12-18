import React, { useMemo, useState } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatShortDate,
  getThisMonthRange,
  getThisWeekRange,
  getTodayDateString,
  getYesterdayDateString,
  summarizeTransactions,
} from '../utils/format';
import { exportToExcel, exportToPDF } from '../utils/export';
import SummaryCards from './SummaryCards';
import PaymentBreakdown from './PaymentBreakdown';
import TransactionList from './TransactionList';

const QUICK_FILTERS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'custom', label: 'Specific Date' },
];

export default function HistoryView({
  user,
  allEntries,
  loading,
  onEditEntry,
  onDeleteEntry,
}) {
  const today = getTodayDateString();
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'yesterday' | 'week' | 'month' | 'custom'
  const [customDate, setCustomDate] = useState(today);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [searchQuery, setSearchQuery] = useState('');

  const { startDate, endDate, periodLabel } = useMemo(() => {
    if (filterMode === 'today') {
      return {
        startDate: today,
        endDate: today,
        periodLabel: `Today (${formatDisplayDate(today)})`,
      };
    }
    if (filterMode === 'yesterday') {
      const yest = getYesterdayDateString();
      return {
        startDate: yest,
        endDate: yest,
        periodLabel: `Yesterday (${formatDisplayDate(yest)})`,
      };
    }
    if (filterMode === 'week') {
      const range = getThisWeekRange(today);
      return {
        ...range,
        periodLabel: `This Week (${formatShortDate(range.startDate)} - ${formatShortDate(
          range.endDate
        )})`,
      };
    }
    if (filterMode === 'month') {
      const range = getThisMonthRange(today);
      return {
        ...range,
        periodLabel: `This Month (${formatShortDate(range.startDate)} - ${formatShortDate(
          range.endDate
        )})`,
      };
    }
    return {
      startDate: customDate,
      endDate: customDate,
      periodLabel: formatDisplayDate(customDate),
    };
  }, [filterMode, customDate, today]);

  const dateFilteredEntries = useMemo(() => {
    return allEntries.filter(
      (item) => item.entry_date >= startDate && item.entry_date <= endDate
    );
  }, [allEntries, startDate, endDate]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateFilteredEntries.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const desc = (item.description || '').toLowerCase();
        const mode = (item.payment_mode || '').toLowerCase();
        return desc.includes(q) || mode.includes(q);
      }
      return true;
    });
  }, [dateFilteredEntries, typeFilter, searchQuery]);

  const summary = useMemo(
    () => summarizeTransactions(dateFilteredEntries),
    [dateFilteredEntries]
  );

  function handleDatePickerChange(value) {
    if (!value) return;
    setCustomDate(value > today ? today : value);
    setFilterMode('custom');
  }

  return (
    <div className="space-y-6">
      {/* Filter Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              History &amp; Date-wise Ledger
            </span>
            <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-slate-900">
              {periodLabel}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportToExcel({
                  entries: visibleEntries,
                  shopName: user?.shopName,
                  periodLabel:
                    startDate === endDate ? startDate : `${startDate}_to_${endDate}`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-800 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportToPDF({
                  entries: visibleEntries,
                  shopName: user?.shopName,
                  periodLabel:
                    startDate === endDate ? startDate : `${startDate}_to_${endDate}`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-800 cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Quick Filter Buttons + Specific Date Picker */}
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_FILTERS.map((f) => {
            const active = filterMode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            );
          })}

          <div className="relative ml-auto w-full sm:w-auto">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="date"
              aria-label="Pick specific history date"
              max={today}
              value={filterMode === 'custom' ? customDate : startDate}
              onChange={(e) => handleDatePickerChange(e.target.value)}
              className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Type Filter & Search */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1 border-t border-slate-100">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
            {[
              { id: 'all', label: 'All' },
              { id: 'income', label: 'Sales Only' },
              { id: 'expense', label: 'Expenses Only' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  typeFilter === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, categories, or Cash/UPI/Card..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Period Summary Cards */}
      <SummaryCards summary={summary} periodSubtitle={`${dateFilteredEntries.length} total`} />

      {/* Sales Breakdown by Mode */}
      <PaymentBreakdown summary={summary} />

      {/* Detailed Ledger List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            Transactions ({visibleEntries.length})
          </h3>
        </div>

        <TransactionList
          entries={visibleEntries}
          loading={loading}
          emptyTitle="No matching transactions found"
          emptySubtitle="Try choosing another date or quick filter above."
          onEdit={onEditEntry}
          onDelete={onDeleteEntry}
        />
      </div>
    </div>
  );
}
