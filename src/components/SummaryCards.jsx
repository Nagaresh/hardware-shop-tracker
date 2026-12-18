import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { formatINR } from '../utils/format';

export default function SummaryCards({ summary, periodSubtitle }) {
  const isProfitPositive = summary.netBalance >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Total Sales (Income) */}
      <div className="rounded-2xl bg-white border-2 border-emerald-200 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Total Sales (Income)
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ArrowDownLeft className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-emerald-700 tabular-nums">
          {formatINR(summary.totalIncome)}
        </p>
        <p className="mt-1.5 text-xs font-medium text-slate-500">
          {summary.incomeCount} {summary.incomeCount === 1 ? 'sale' : 'sales'}
          {periodSubtitle ? ` • ${periodSubtitle}` : ''}
        </p>
      </div>

      {/* Total Expenses */}
      <div className="rounded-2xl bg-white border-2 border-rose-200 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
            Total Expenses
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-rose-700 tabular-nums">
          {formatINR(summary.totalExpense)}
        </p>
        <p className="mt-1.5 text-xs font-medium text-slate-500">
          {summary.expenseCount} {summary.expenseCount === 1 ? 'expense' : 'expenses'}
          {periodSubtitle ? ` • ${periodSubtitle}` : ''}
        </p>
      </div>

      {/* Net Profit / Balance */}
      <div className="rounded-2xl bg-slate-900 text-white border-2 border-slate-800 p-5 shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Net Profit / Balance
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-200">
            <Wallet className="h-5 w-5" />
          </span>
        </div>
        <p
          className={`mt-3 text-3xl font-extrabold tabular-nums ${
            isProfitPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatINR(summary.netBalance)}
        </p>
        <p className="mt-1.5 text-xs font-medium text-slate-400">
          {isProfitPositive ? 'Net surplus' : 'Net deficit'} (Sales − Expenses)
        </p>
      </div>
    </div>
  );
}
