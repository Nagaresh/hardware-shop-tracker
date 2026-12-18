/**
 * Date and Indian Rupee (INR) formatting helpers.
 * All date helpers operate on local calendar dates (YYYY-MM-DD) to avoid UTC off-by-one shifts.
 */

export function toLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString() {
  return toLocalDateString(new Date());
}

export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateString(dateStr, deltaDays) {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateString(date);
}

export function getYesterdayDateString() {
  return shiftDateString(getTodayDateString(), -1);
}

export function getThisWeekRange(referenceDateStr = getTodayDateString()) {
  const date = parseLocalDate(referenceDateStr);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const start = new Date(date);
  start.setDate(date.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    startDate: toLocalDateString(start),
    endDate: toLocalDateString(end),
  };
}

export function getThisMonthRange(referenceDateStr = getTodayDateString()) {
  const date = parseLocalDate(referenceDateStr);
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return {
    startDate: toLocalDateString(start),
    endDate: toLocalDateString(end),
  };
}

export function formatINR(value, { showSign = false } = {}) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);

  if (num < 0) {
    return `-₹${formatted}`;
  }
  if (showSign && num > 0) {
    return `+₹${formatted}`;
  }
  return `₹${formatted}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDisplayTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function summarizeTransactions(entries) {
  const summary = {
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    incomeCount: 0,
    expenseCount: 0,
    salesByMode: {
      Cash: { amount: 0, count: 0 },
      UPI: { amount: 0, count: 0 },
      Card: { amount: 0, count: 0 },
    },
  };

  for (const item of entries) {
    const amount = Number(item.amount) || 0;
    if (item.type === 'income') {
      summary.totalIncome += amount;
      summary.incomeCount += 1;
      const mode = summary.salesByMode[item.payment_mode] ? item.payment_mode : 'Cash';
      summary.salesByMode[mode].amount += amount;
      summary.salesByMode[mode].count += 1;
    } else if (item.type === 'expense') {
      summary.totalExpense += amount;
      summary.expenseCount += 1;
    }
  }

  summary.netBalance = summary.totalIncome - summary.totalExpense;
  return summary;
}
