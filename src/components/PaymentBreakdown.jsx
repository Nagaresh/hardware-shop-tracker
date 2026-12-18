import React from 'react';
import { Banknote, CreditCard, Smartphone } from 'lucide-react';
import { formatINR } from '../utils/format';

const MODES = [
  {
    key: 'Cash',
    label: 'Cash',
    icon: Banknote,
    accent: 'text-emerald-700',
    iconBg: 'bg-emerald-100 text-emerald-700',
    bar: 'bg-emerald-500',
  },
  {
    key: 'UPI',
    label: 'UPI',
    icon: Smartphone,
    accent: 'text-sky-700',
    iconBg: 'bg-sky-100 text-sky-700',
    bar: 'bg-sky-500',
  },
  {
    key: 'Card',
    label: 'Card',
    icon: CreditCard,
    accent: 'text-indigo-700',
    iconBg: 'bg-indigo-100 text-indigo-700',
    bar: 'bg-indigo-500',
  },
];

export default function PaymentBreakdown({ summary }) {
  const totalSales = summary.totalIncome || 0;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Total Sales by Payment Mode
        </h2>
        <span className="text-xs font-semibold text-slate-500 tabular-nums">
          Total: {formatINR(totalSales)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {MODES.map((mode) => {
          const stats = summary.salesByMode[mode.key] || { amount: 0, count: 0 };
          const pct = totalSales > 0 ? Math.round((stats.amount / totalSales) * 100) : 0;
          const Icon = mode.icon;

          return (
            <div
              key={mode.key}
              className="rounded-xl bg-slate-50 border border-slate-200 p-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${mode.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-bold text-slate-800">{mode.label}</span>
                </div>
                <span className="text-xs font-semibold text-slate-500">{pct}%</span>
              </div>

              <p className={`mt-2.5 text-xl font-extrabold tabular-nums ${mode.accent}`}>
                {formatINR(stats.amount)}
              </p>

              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${mode.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="mt-1.5 text-xs text-slate-500">
                {stats.count} {stats.count === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
