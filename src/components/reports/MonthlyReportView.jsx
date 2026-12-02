import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Share2,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  FileDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { jsPDF } from 'jspdf';
import { useSpendX } from '../../context/SpendXContext';
import { buildMonthlyReport, exportTransactionsCsv, formatMoney } from '../../utils/finance';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function MonthlyReportView() {
  const { activeWorkspace, currency, pushToast } = useSpendX();
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [collapsed, setCollapsed] = useState({});

  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear(), now.getFullYear() - 1]);
    (activeWorkspace?.transactions || []).forEach((t) => {
      const y = Number(t.date?.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [activeWorkspace?.transactions, now]);

  const report = useMemo(
    () => buildMonthlyReport(activeWorkspace, selectedYear, selectedMonth),
    [activeWorkspace, selectedYear, selectedMonth]
  );

  const toggleSection = (key) => setCollapsed((c) => ({ ...c, [key]: !c[key] }));

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    doc.setFillColor(8, 7, 13);
    doc.rect(0, 0, 210, 36, 'F');
    doc.setTextColor(244, 213, 141);
    doc.setFontSize(20);
    doc.text('SpendX — Monthly Financial Report', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(200, 195, 215);
    doc.text(
      `Workspace: ${activeWorkspace?.name}   |   Period: ${MONTH_NAMES[selectedMonth]} ${selectedYear}   |   Currency: ${currency}`,
      14,
      27
    );

    doc.setTextColor(20, 20, 35);
    doc.setFontSize(13);
    doc.text('1. Financial Overview', 14, 48);
    doc.setFontSize(10);
    const overviewLines = [
      `Total Income: ${formatMoney(report.overview.totalIncome, currency)}`,
      `Total Expenses: ${formatMoney(report.overview.totalExpenses, currency)}`,
      `Net Savings: ${formatMoney(report.overview.netSavings, currency)}`,
      `Savings Rate: ${report.overview.savingsRate}%`,
      `Total Transactions: ${report.overview.transactionCount}`,
      `Budget Utilization: ${report.overview.budgetUtilization}% (Budget: ${formatMoney(report.overview.monthlyBudget, currency)})`,
    ];
    overviewLines.forEach((line, i) => doc.text(line, 16, 56 + i * 6));

    doc.setFontSize(13);
    doc.text('2. Expense Analysis & Comparison', 14, 100);
    doc.setFontSize(10);
    const analysisLines = [
      `Daily Spending Average: ${formatMoney(report.analysis.dailyAverage, currency)}`,
      `Highest Expense: ${
        report.analysis.highestExpense
          ? `${report.analysis.highestExpense.name} (${formatMoney(report.analysis.highestExpense.amount, currency)})`
          : 'None'
      }`,
      `Cash vs Digital: ${formatMoney(report.analysis.cashSpending, currency)} cash / ${formatMoney(report.analysis.digitalSpending, currency)} digital`,
      `vs Previous Month — Income: ${report.comparison.incomeGrowth}% | Expenses: ${report.comparison.expenseGrowth}%`,
    ];
    analysisLines.forEach((line, i) => doc.text(line, 16, 108 + i * 6));

    doc.setFontSize(13);
    doc.text('3. Top Categories', 14, 140);
    doc.setFontSize(10);
    report.analysis.topFiveCategories.forEach((cat, i) => {
      doc.text(
        `${i + 1}. ${cat.name}: ${formatMoney(cat.spent, currency)} (${cat.share}% share | ${cat.deltaPct >= 0 ? '+' : ''}${cat.deltaPct.toFixed(1)}% vs prev mo)`,
        16,
        148 + i * 6
      );
    });

    doc.save(`spendx-report-${report.ym}.pdf`);
    pushToast('PDF report downloaded', 'gold');
  };

  const handleShare = async () => {
    const summary = `SpendX Report (${MONTH_NAMES[selectedMonth]} ${selectedYear} — ${activeWorkspace?.name}):\nIncome: ${formatMoney(
      report.overview.totalIncome,
      currency
    )}\nExpenses: ${formatMoney(report.overview.totalExpenses, currency)}\nNet Savings: ${formatMoney(
      report.overview.netSavings,
      currency
    )} (${report.overview.savingsRate}%)`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `SpendX Report ${report.label}`, text: summary });
      } else {
        await navigator.clipboard.writeText(summary);
        pushToast('Report summary copied to clipboard', 'gold');
      }
    } catch {
      await navigator.clipboard?.writeText(summary);
      pushToast('Report summary copied to clipboard', 'gold');
    }
  };

  const tooltipStyle = {
    backgroundColor: 'rgba(12,8,22,0.95)',
    border: '1px solid rgba(214,173,96,0.35)',
    borderRadius: '12px',
    color: '#fff',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Executive Financial Statement
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Monthly Financial Report</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="glass-panel rounded-2xl px-3.5 py-2 text-xs font-bold outline-none dark:bg-[#160D29]"
          >
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="glass-panel rounded-2xl px-3.5 py-2 text-xs font-bold outline-none dark:bg-[#160D29]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-3.5 py-2 text-xs font-bold text-[#08070D] shadow-neon-gold"
          >
            <FileDown className="h-4 w-4" />
            <span>PDF</span>
          </button>

          <button
            onClick={() =>
              exportTransactionsCsv(
                report.transactions,
                activeWorkspace?.categories || [],
                activeWorkspace?.wallets || [],
                currency
              )
            }
            className="glass-panel flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <Download className="h-3.5 w-3.5 text-[#A855F7]" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="glass-panel flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <Printer className="h-3.5 w-3.5 text-[#D6AD60]" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            onClick={handleShare}
            className="glass-panel flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <Share2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </div>

      {/* Section 1: Financial Overview */}
      <div className="glass-panel-gold rounded-3xl p-5">
        <button
          type="button"
          onClick={() => toggleSection('overview')}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6AD60]">
              {MONTH_NAMES[selectedMonth]} {selectedYear} • {activeWorkspace?.name}
            </span>
            <h2 className="font-display text-lg font-bold">Financial Overview</h2>
          </div>
          <ChevronDown className={`h-4 w-4 transition ${collapsed.overview ? '-rotate-90' : ''}`} />
        </button>

        {!collapsed.overview && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Income', value: formatMoney(report.overview.totalIncome, currency), tone: 'text-emerald-400' },
              { label: 'Total Expenses', value: formatMoney(report.overview.totalExpenses, currency), tone: 'text-rose-400' },
              { label: 'Net Savings', value: formatMoney(report.overview.netSavings, currency), tone: 'text-[#F4D58D]' },
              { label: 'Savings Rate', value: `${report.overview.savingsRate}%`, tone: 'text-[#A855F7]' },
              { label: 'Transactions', value: String(report.overview.transactionCount), tone: '' },
              { label: 'Budget Used', value: `${report.overview.budgetUtilization}%`, tone: 'text-[#D6AD60]' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                <p className="text-[11px] text-[var(--sx-muted)]">{item.label}</p>
                <p className={`mt-1 font-mono text-base font-bold sm:text-lg ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Comparison vs Previous Month & Expense Analysis */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-5 lg:col-span-6">
          <h3 className="font-display text-base font-bold">Month-over-Month Comparison</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Income Growth', pct: report.comparison.incomeGrowth, prev: report.comparison.prevIncome, goodUp: true },
              { label: 'Expense Growth', pct: report.comparison.expenseGrowth, prev: report.comparison.prevExpenses, goodUp: false },
              { label: 'Savings Delta', pct: report.comparison.savingsImprovement, prev: report.comparison.prevSavings, goodUp: true },
            ].map((c) => {
              const positive = c.goodUp ? c.pct >= 0 : c.pct <= 0;
              return (
                <div key={c.label} className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                  <p className="text-[11px] text-[var(--sx-muted)]">{c.label}</p>
                  <p className={`mt-1 flex items-center gap-1 font-mono text-base font-bold ${positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {c.pct >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                    {c.pct >= 0 ? '+' : ''}
                    {c.pct}%
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--sx-muted)]">Prev: {formatMoney(c.prev, currency)}</p>
                </div>
              );
            })}
          </div>

          <h4 className="mt-5 font-display text-sm font-bold">Expense Analysis Highlights</h4>
          <div className="mt-2.5 space-y-2 text-xs">
            <div className="flex justify-between rounded-xl bg-black/15 px-3 py-2 dark:bg-black/30">
              <span className="text-[var(--sx-muted)]">Daily Spending Average</span>
              <span className="font-mono font-bold">{formatMoney(report.analysis.dailyAverage, currency)}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-black/15 px-3 py-2 dark:bg-black/30">
              <span className="text-[var(--sx-muted)]">Highest Individual Expense</span>
              <span className="font-mono font-bold text-rose-400">
                {report.analysis.highestExpense
                  ? `${report.analysis.highestExpense.name} (${formatMoney(report.analysis.highestExpense.amount, currency)})`
                  : 'None'}
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-black/15 px-3 py-2 dark:bg-black/30">
              <span className="text-[var(--sx-muted)]">Cash vs Digital Spend</span>
              <span className="font-mono font-bold">
                {formatMoney(report.analysis.cashSpending, currency)} / {formatMoney(report.analysis.digitalSpending, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Top 5 Categories */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-6">
          <h3 className="font-display text-base font-bold">Top Five Spending Categories</h3>
          <div className="mt-4 space-y-3">
            {report.analysis.topFiveCategories.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--sx-muted)]">No expenses recorded in this month.</p>
            ) : (
              report.analysis.topFiveCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{cat.name}</span>
                    <div className="flex items-center gap-2 font-mono">
                      <span className={cat.deltaPct <= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {cat.deltaPct >= 0 ? '+' : ''}
                        {cat.deltaPct.toFixed(0)}%
                      </span>
                      <span className="font-bold text-[#F4D58D]">{formatMoney(cat.spent, currency)}</span>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-purple-500/15">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, cat.share)}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Section 3: 4 Visualizations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-display text-base font-bold">Income vs Expense (6-Month Window)</h3>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.charts.trendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#A5A0B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#A5A0B2', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="income" name="Income" fill="#D6AD60" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#7029D9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-display text-base font-bold">Category Distribution</h3>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report.analysis.catBreakdown.filter((c) => c.spent > 0)}
                  dataKey="spent"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {report.analysis.catBreakdown
                    .filter((c) => c.spent > 0)
                    .map((c) => (
                      <Cell key={c.id} fill={c.color} />
                    ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(v, currency)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-display text-base font-bold">Daily Spending ({MONTH_NAMES[selectedMonth]})</h3>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.charts.dailySeries}>
                <XAxis dataKey="day" tick={{ fill: '#A5A0B2', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#A5A0B2', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatMoney(v, currency), 'Spent']} />
                <Bar dataKey="spent" fill="#A855F7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-display text-base font-bold">Savings Trend</h3>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.charts.trendSeries}>
                <defs>
                  <linearGradient id="reportSavGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F4D58D" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#7029D9" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fill: '#A5A0B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#A5A0B2', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(v, currency)} />
                <Area type="monotone" dataKey="cumulativeSavings" name="Cumulative Savings" stroke="#F4D58D" fill="url(#reportSavGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
