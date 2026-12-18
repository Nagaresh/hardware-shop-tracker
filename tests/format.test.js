import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  getThisMonthRange,
  getThisWeekRange,
  shiftDateString,
  summarizeTransactions,
} from '../src/utils/format.js';

test('formatINR formats Indian Rupees with Indian digit grouping', () => {
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(450), '₹450');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(-2450), '-₹2,450');
  assert.equal(formatINR(1500, { showSign: true }), '+₹1,500');
  assert.equal(formatINR(99.5), '₹99.50');
});

test('shiftDateString shifts local dates accurately across month boundaries', () => {
  assert.equal(shiftDateString('2026-12-18', -1), '2026-12-17');
  assert.equal(shiftDateString('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDateString('2026-12-31', 1), '2027-01-01');
});

test('getThisWeekRange and getThisMonthRange compute expected ranges', () => {
  // 2026-12-18 is a Friday -> Monday is 2026-12-14, Sunday is 2026-12-20
  assert.deepEqual(getThisWeekRange('2026-12-18'), {
    startDate: '2026-12-14',
    endDate: '2026-12-20',
  });
  assert.deepEqual(getThisMonthRange('2026-12-18'), {
    startDate: '2026-12-01',
    endDate: '2026-12-31',
  });
});

test('summarizeTransactions totals income, expense, net balance, and payment modes', () => {
  const entries = [
    { type: 'income', amount: 1200, payment_mode: 'Cash' },
    { type: 'income', amount: 3500, payment_mode: 'UPI' },
    { type: 'income', amount: 800, payment_mode: 'Card' },
    { type: 'expense', amount: 1500, payment_mode: 'Cash' },
    { type: 'expense', amount: 250, payment_mode: 'UPI' },
  ];

  const summary = summarizeTransactions(entries);
  assert.equal(summary.totalIncome, 5500);
  assert.equal(summary.totalExpense, 1750);
  assert.equal(summary.netBalance, 3750);
  assert.equal(summary.incomeCount, 3);
  assert.equal(summary.expenseCount, 2);
  assert.deepEqual(summary.salesByMode.Cash, { amount: 1200, count: 1 });
  assert.deepEqual(summary.salesByMode.UPI, { amount: 3500, count: 1 });
  assert.deepEqual(summary.salesByMode.Card, { amount: 800, count: 1 });
});
