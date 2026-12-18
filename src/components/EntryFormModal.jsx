import React, { useEffect, useState } from 'react';
import { Banknote, CreditCard, Smartphone, X, Check } from 'lucide-react';
import { getTodayDateString } from '../utils/format';

const PAYMENT_MODES = [
  { value: 'Cash', label: 'Cash', icon: Banknote },
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'Card', label: 'Card', icon: CreditCard },
];

const INCOME_PRESETS = [
  'Cement & pipes',
  'Nuts, bolts & tools',
  'Paint & brushes',
  'Electrical & wires',
  'Plumbing fittings',
  'Counter sale',
];

const EXPENSE_PRESETS = [
  'Stock purchase',
  'Transport',
  'Electricity',
  'Tea/Snacks',
  'Staff wages',
  'Shop maintenance',
];

export default function EntryFormModal({
  isOpen,
  initialType = 'income',
  defaultDate,
  editingEntry = null,
  onClose,
  onSave,
}) {
  const [type, setType] = useState(initialType);
  const [entryDate, setEntryDate] = useState(defaultDate || getTodayDateString());
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingEntry) {
      setType(editingEntry.type);
      setEntryDate(editingEntry.entry_date);
      setAmount(String(editingEntry.amount));
      setPaymentMode(editingEntry.payment_mode || 'Cash');
      setDescription(editingEntry.description || '');
    } else {
      setType(initialType);
      setEntryDate(defaultDate || getTodayDateString());
      setAmount('');
      setPaymentMode('Cash');
      setDescription('');
    }
  }, [isOpen, initialType, defaultDate, editingEntry]);

  if (!isOpen) return null;

  const today = getTodayDateString();
  const isIncome = type === 'income';
  const presets = isIncome ? INCOME_PRESETS : EXPENSE_PRESETS;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than ₹0.');
      return;
    }
    if (!entryDate) {
      setError('Please select a date.');
      return;
    }
    if (entryDate > today) {
      setError(
        isIncome
          ? 'Cannot add sales (income) for a future date. Please select today or an earlier date.'
          : 'Future dates are not allowed. Please select today or an earlier date.'
      );
      return;
    }
    if (!isIncome && !description.trim()) {
      setError('Please enter or tap an expense category/description.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingEntry?.id,
        entry_date: entryDate,
        type,
        amount: parsedAmount,
        payment_mode: paymentMode,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save entry. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {editingEntry
              ? 'Edit Entry'
              : isIncome
              ? 'Add Sale (Income)'
              : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => setType('income')}
              className={`rounded-lg py-2.5 text-sm font-bold transition cursor-pointer ${
                isIncome
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + Sale (Income)
            </button>
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`rounded-lg py-2.5 text-sm font-bold transition cursor-pointer ${
                !isIncome
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + Expense
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Amount (₹) */}
          <div>
            <label
              htmlFor="entry-amount"
              className="block text-sm font-bold text-slate-700 mb-1.5"
            >
              Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-slate-500">
                ₹
              </span>
              <input
                id="entry-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className={`w-full rounded-xl border-2 pl-10 pr-4 py-3.5 text-2xl font-extrabold tabular-nums text-slate-900 focus:outline-none ${
                  isIncome
                    ? 'border-emerald-200 focus:border-emerald-600'
                    : 'border-rose-200 focus:border-rose-600'
                }`}
              />
            </div>
          </div>

          {/* Date & Payment Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="entry-date"
                className="block text-sm font-bold text-slate-700 mb-1.5"
              >
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                required
                max={today}
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-700 mb-1.5">
                Payment Mode
              </span>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = paymentMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setPaymentMode(mode.value)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-2.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Description / Category */}
          <div>
            <label
              htmlFor="entry-description"
              className="block text-sm font-bold text-slate-700 mb-1.5"
            >
              {isIncome ? 'Item / Short Note (optional)' : 'Category or Description'}
            </label>
            <input
              id="entry-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isIncome
                  ? 'e.g., Cement & pipes, 2kg nails...'
                  : 'e.g., Stock purchase, Electricity, Tea/Snacks'
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />

            {/* Quick tap chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const selected = description === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDescription(preset)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      selected
                        ? isIncome
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-3.5 text-sm font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`flex-[2] inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-base font-bold text-white shadow-md transition cursor-pointer disabled:opacity-60 ${
                isIncome
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
              }`}
            >
              <Check className="h-5 w-5" />
              {saving
                ? 'Saving...'
                : editingEntry
                ? 'Update Entry'
                : isIncome
                ? 'Save Sale'
                : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
