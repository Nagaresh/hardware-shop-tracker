import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatDisplayTime,
  formatINR,
  formatShortDate,
  summarizeTransactions,
} from './format';

function buildSafeFilename(prefix, periodLabel, ext) {
  const cleanLabel = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${prefix}-${cleanLabel || 'report'}.${ext}`;
}

export function exportToExcel({ entries, shopName, periodLabel }) {
  const summary = summarizeTransactions(entries);

  const ledgerRows = entries.map((item, index) => ({
    '#': index + 1,
    Date: item.entry_date,
    Time: formatDisplayTime(item.created_at),
    Type: item.type === 'income' ? 'Sale (Income)' : 'Expense',
    Description: item.description || (item.type === 'income' ? 'Counter Sale' : 'General Expense'),
    'Payment Mode': item.payment_mode,
    'Income (INR)': item.type === 'income' ? Number(item.amount) : 0,
    'Expense (INR)': item.type === 'expense' ? Number(item.amount) : 0,
  }));

  const summaryRows = [
    { Metric: 'Shop Name', Value: shopName || 'My Hardware Shop' },
    { Metric: 'Period', Value: periodLabel },
    { Metric: 'Generated On', Value: new Date().toLocaleString('en-IN') },
    { Metric: '', Value: '' },
    { Metric: 'Total Sales (Income)', Value: summary.totalIncome },
    { Metric: 'Total Expenses', Value: summary.totalExpense },
    { Metric: 'Net Profit / Balance', Value: summary.netBalance },
    { Metric: '', Value: '' },
    { Metric: 'Sales - Cash', Value: summary.salesByMode.Cash.amount },
    { Metric: 'Sales - UPI', Value: summary.salesByMode.UPI.amount },
    { Metric: 'Sales - Card', Value: summary.salesByMode.Card.amount },
  ];

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 24 }, { wch: 28 }];

  const wsLedger = XLSX.utils.json_to_sheet(
    ledgerRows.length
      ? ledgerRows
      : [
          {
            '#': '-',
            Date: '-',
            Time: '-',
            Type: '-',
            Description: 'No entries in this period',
            'Payment Mode': '-',
            'Income (INR)': 0,
            'Expense (INR)': 0,
          },
        ]
  );
  wsLedger['!cols'] = [
    { wch: 5 },
    { wch: 13 },
    { wch: 11 },
    { wch: 16 },
    { wch: 32 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
  ];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
  XLSX.utils.book_append_sheet(wb, wsLedger, 'Transactions');
  XLSX.writeFile(wb, buildSafeFilename('hardware-khata', periodLabel, 'xlsx'));
}

function pdfCurrency(amount) {
  // jsPDF's standard Helvetica font does not include the U+20B9 Rupee glyph,
  // so use "Rs." in PDF tables for clean rendering without garbled characters.
  const formatted = formatINR(amount).replace('₹', 'Rs. ');
  return formatted;
}

export function exportToPDF({ entries, shopName, periodLabel }) {
  const summary = summarizeTransactions(entries);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 82, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(shopName || 'Hardware Shop Khata', 40, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(`Sales & Expenses Report  |  Period: ${periodLabel}`, 40, 56);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 40, 70);

  // Summary boxes
  const yStart = 100;
  const boxWidth = 165;
  const boxes = [
    {
      label: 'TOTAL SALES (INCOME)',
      value: pdfCurrency(summary.totalIncome),
      bg: [236, 253, 245],
      text: [4, 120, 87],
    },
    {
      label: 'TOTAL EXPENSES',
      value: pdfCurrency(summary.totalExpense),
      bg: [255, 241, 242],
      text: [190, 18, 60],
    },
    {
      label: 'NET PROFIT / BALANCE',
      value: pdfCurrency(summary.netBalance),
      bg: [241, 245, 249],
      text: [15, 23, 42],
    },
  ];

  boxes.forEach((box, idx) => {
    const x = 40 + idx * (boxWidth + 10);
    doc.setFillColor(...box.bg);
    doc.roundedRect(x, yStart, boxWidth, 54, 6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, x + 12, yStart + 18);
    doc.setFontSize(14);
    doc.setTextColor(...box.text);
    doc.text(box.value, x + 12, yStart + 40);
  });

  // Payment mode breakdown line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Sales by Mode — Cash: ${pdfCurrency(summary.salesByMode.Cash.amount)}   |   UPI: ${pdfCurrency(summary.salesByMode.UPI.amount)}   |   Card: ${pdfCurrency(summary.salesByMode.Card.amount)}`,
    40,
    176
  );

  const tableRows = entries.map((item) => [
    formatShortDate(item.entry_date),
    item.type === 'income' ? 'Sale (Income)' : 'Expense',
    item.description || (item.type === 'income' ? 'Counter Sale' : 'General Expense'),
    item.payment_mode,
    item.type === 'income'
      ? `+${pdfCurrency(item.amount)}`
      : `-${pdfCurrency(item.amount)}`,
  ]);

  autoTable(doc, {
    startY: 192,
    head: [['Date', 'Type', 'Description', 'Mode', 'Amount']],
    body: tableRows.length
      ? tableRows
      : [['-', '-', 'No entries recorded for this period.', '-', '-']],
    theme: 'striped',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { cellWidth: 78 },
      1: { cellWidth: 78 },
      3: { cellWidth: 55 },
      4: { halign: 'right', cellWidth: 95, fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 1) {
        if (data.cell.raw === 'Sale (Income)') {
          data.cell.styles.textColor = [4, 120, 87];
        } else if (data.cell.raw === 'Expense') {
          data.cell.styles.textColor = [190, 18, 60];
        }
      }
      if (data.section === 'body' && data.column.index === 4) {
        const text = String(data.cell.raw || '');
        if (text.startsWith('+')) {
          data.cell.styles.textColor = [4, 120, 87];
        } else if (text.startsWith('-')) {
          data.cell.styles.textColor = [190, 18, 60];
        }
      }
    },
  });

  doc.save(buildSafeFilename('hardware-khata', periodLabel, 'pdf'));
}
