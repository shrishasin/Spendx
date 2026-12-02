import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Filter,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import {
  buildCategoryBreakdown,
  buildMonthComparison,
  buildMonthlySeries,
  buildWeeklySpendingSeries,
  filterTransactionsByRange,
  formatMoney,
} from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';

export default function AnalyticsView() {
  const { activeWorkspace, currency, dateRange, customRange } = useSpendX();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState('6m'); // 6m | year
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [drilldown, setDrilldown] = useState(null); // { title, transactions }

  const transactions = activeWorkspace?.transactions || [];
  const categories = activeWorkspace?.categories || [];

  const availableYears = useMemo(() => {
    const years = new Set([new Date().getFullYear(), new Date().getFullYear() - 1]);
    transactions.forEach((t) => {
      const y = Number(t.date?.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const monthlySeries = useMemo(
    () =>
      buildMonthlySeries(
        transactions,
        selectedCategory,
        viewMode === 'year' ? selectedYear : null
      ),
    [transactions, selectedCategory, viewMode, selectedYear]
  );

  const weeklySeries = useMemo(() => {
    const filtered =
      selectedCategory === 'all'
        ? transactions
        : transactions.filter((t) => t.categoryId === selectedCategory);
    return buildWeeklySpendingSeries(filtered);
  }, [transactions, selectedCategory]);

  const periodTransactions = useMemo(() => {
    const base = filterTransactionsByRange(transactions, dateRange, customRange.start, customRange.end);
    return selectedCategory === 'all' ? base : base.filter((t) => t.categoryId === selectedCategory);
  }, [transactions, dateRange, customRange, selectedCategory]);

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(activeWorkspace, periodTransactions),
    [activeWorkspace, periodTransactions]
  );

  const budgetVsActual = useMemo(
    () =>
      categoryBreakdown
        .filter((c) => c.budget > 0 || c.spent > 0)
        .slice(0, 8)
        .map((c) => ({
          id: c.id,
          name: c.name.split(' ')[0],
          fullName: c.name,
          Budget: c.budget,
          Spent: c.spent,
          color: c.color,
          transactions: c.transactions,
        })),
    [categoryBreakdown]
  );

  const comparison = useMemo(
    () => buildMonthComparison(transactions, selectedCategory),
    [transactions, selectedCategory]
  );

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const tooltipStyle = {
    backgroundColor: 'rgba(12, 8, 22, 0.94)',
    border: '1px solid rgba(214, 173, 96, 0.35)',
    borderRadius: '14px',
    color: '#FFFFFF',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Header & Interactive Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Interactive Intelligence
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Financial Analytics</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="glass-panel flex items-center gap-2 rounded-2xl px-3 py-2">
            <Filter className="h-3.5 w-3.5 text-[#A855F7]" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-xs font-semibold outline-none dark:bg-[#160D29]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="glass-panel flex items-center gap-1 rounded-2xl p-1">
            <button
              onClick={() => setViewMode('6m')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === '6m'
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white'
                  : 'text-[var(--sx-muted)]'
              }`}
            >
              6-Month Trend
            </button>
            <button
              onClick={() => setViewMode('year')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'year'
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white'
                  : 'text-[var(--sx-muted)]'
              }`}
            >
              Yearly ({selectedYear})
            </button>
          </div>

          {viewMode === 'year' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="glass-panel rounded-2xl px-3 py-2 text-xs font-semibold outline-none dark:bg-[#160D29]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Previous Month Comparison Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Monthly Income vs Last Month',
            curr: comparison.current.income,
            prev: comparison.previous.income,
            delta: comparison.incomeDelta,
            goodWhenUp: true,
          },
          {
            title: 'Monthly Spend vs Last Month',
            curr: comparison.current.expense,
            prev: comparison.previous.expense,
            delta: comparison.expenseDelta,
            goodWhenUp: false,
          },
          {
            title: 'Monthly Net Savings vs Last Month',
            curr: comparison.current.savings,
            prev: comparison.previous.savings,
            delta: comparison.savingsDelta,
            goodWhenUp: true,
          },
        ].map((item) => {
          const positive = item.goodWhenUp ? item.delta >= 0 : item.delta <= 0;
          return (
            <div key={item.title} className="glass-panel rounded-2xl p-4">
              <p className="text-xs font-medium text-[var(--sx-muted)]">{item.title}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-xl font-bold">
                  {formatMoney(item.curr, currency)}
                </span>
                <span
                  className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                    positive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {item.delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {item.delta >= 0 ? '+' : ''}
                  {item.delta.toFixed(1)}%
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--sx-muted)]">
                Previous month: {formatMoney(item.prev, currency)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Click-to-inspect tip */}
      <div className="flex items-center gap-2 rounded-2xl border border-[#D6AD60]/25 bg-[#D6AD60]/10 px-4 py-2 text-xs text-[#F4D58D]">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>Hover any chart for exact figures. Click any bar or category slice to inspect its underlying transactions.</span>
      </div>

      {/* Row 1: Monthly Income vs Expense & Weekly Spending */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold">
                {viewMode === 'year' ? `Yearly Financial Overview (${selectedYear})` : 'Monthly Income vs Expense'}
              </h3>
              <p className="text-xs text-[var(--sx-muted)]">Click a month bar to drill into transactions</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlySeries}
                onClick={(state) => {
                  if (state?.activePayload?.[0]?.payload) {
                    const p = state.activePayload[0].payload;
                    setDrilldown({ title: `${p.label} ${p.year} Transactions`, transactions: p.transactions });
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#A5A0B2', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#A5A0B2', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value, name) => [formatMoney(value, currency), name]}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#D6AD60" radius={[8, 8, 0, 0]} className="cursor-pointer" />
                <Bar dataKey="expense" name="Expenses" fill="#7029D9" radius={[8, 8, 0, 0]} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Spending Graph */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold">Weekly Spending Velocity</h3>
            <p className="text-xs text-[var(--sx-muted)]">Monday – Sunday daily expense distribution</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklySeries}
                onClick={(state) => {
                  if (state?.activePayload?.[0]?.payload) {
                    const p = state.activePayload[0].payload;
                    setDrilldown({ title: `${p.day} (${p.date}) Expenses`, transactions: p.transactions });
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#A5A0B2', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#A5A0B2', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [formatMoney(val, currency), 'Spent']} />
                <Bar dataKey="amount" name="Spent" fill="#A855F7" radius={[8, 8, 0, 0]} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Category Breakdown + Savings Growth */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Category Donut */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-5">
          <h3 className="font-display text-base font-bold">Category-Wise Expense Breakdown</h3>
          <p className="text-xs text-[var(--sx-muted)]">Click any slice to view category transactions</p>

          <div className="mt-2 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown.filter((c) => c.spent > 0)}
                  dataKey="spent"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                  onClick={(entry) => {
                    if (entry?.transactions) {
                      setDrilldown({ title: `${entry.name} Expenses`, transactions: entry.transactions });
                    }
                  }}
                  className="cursor-pointer"
                >
                  {categoryBreakdown
                    .filter((c) => c.spent > 0)
                    .map((entry) => (
                      <Cell key={entry.id} fill={entry.color} stroke="rgba(8,7,13,0.6)" />
                    ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatMoney(val, currency)} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {categoryBreakdown
              .filter((c) => c.spent > 0)
              .slice(0, 6)
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => setDrilldown({ title: `${c.name} Expenses`, transactions: c.transactions })}
                  className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-black/10 px-2.5 py-1.5 text-left text-xs transition hover:border-[#D6AD60]/40 dark:bg-black/25"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="font-mono font-semibold">{c.share}%</span>
                </button>
              ))}
          </div>
        </div>

        {/* Savings Growth Graph */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-7">
          <h3 className="font-display text-base font-bold">Savings Growth Trajectory</h3>
          <p className="text-xs text-[var(--sx-muted)]">Cumulative net savings progression over selected period</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <defs>
                  <linearGradient id="savingsGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D6AD60" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#7029D9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#A5A0B2', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#A5A0B2', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v, name) => [formatMoney(v, currency), name]}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeSavings"
                  name="Cumulative Savings"
                  stroke="#F4D58D"
                  strokeWidth={2.5}
                  fill="url(#savingsGoldGrad)"
                />
                <Line type="monotone" dataKey="net" name="Monthly Net" stroke="#A855F7" strokeWidth={2} dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Budget Utilization Graph */}
      <div className="glass-panel rounded-3xl p-5">
        <h3 className="font-display text-base font-bold">Budget Utilization vs Category Target</h3>
        <p className="text-xs text-[var(--sx-muted)]">Click any bar to inspect category expenses</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={budgetVsActual}
              onClick={(state) => {
                if (state?.activePayload?.[0]?.payload) {
                  const p = state.activePayload[0].payload;
                  setDrilldown({ title: `${p.fullName} Expenses`, transactions: p.transactions });
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#A5A0B2', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: '#A5A0B2', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatMoney(v, currency), n]} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Budget" fill="rgba(214, 173, 96, 0.35)" stroke="#D6AD60" radius={[8, 8, 0, 0]} className="cursor-pointer" />
              <Bar dataKey="Spent" fill="#A855F7" radius={[8, 8, 0, 0]} className="cursor-pointer" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Drilldown Transaction Modal */}
      {drilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel-gold w-full max-w-xl rounded-3xl p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6AD60]">
                  Chart Drilldown
                </span>
                <h4 className="font-display text-lg font-bold">{drilldown.title}</h4>
              </div>
              <button
                onClick={() => setDrilldown(null)}
                className="rounded-full border border-purple-500/25 p-2 text-[var(--sx-muted)] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {drilldown.transactions.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--sx-muted)]">No transactions in this slice.</p>
              ) : (
                drilldown.transactions.map((tx) => {
                  const cat = catMap[tx.categoryId];
                  const Icon = getCategoryIcon(cat?.icon);
                  const isInc = tx.type === 'income';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/20 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: isInc ? 'rgba(52,211,153,0.16)' : `${cat?.color || '#A855F7'}22`,
                            color: isInc ? '#34D399' : cat?.color || '#A855F7',
                          }}
                        >
                          {isInc ? <ArrowUpRight className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{tx.name}</p>
                          <p className="text-[11px] text-[var(--sx-muted)]">
                            {cat?.name || 'Other'} • {tx.date} {tx.time}
                          </p>
                        </div>
                      </div>
                      <span className={`font-mono text-sm font-bold ${isInc ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isInc ? '+' : '-'}
                        {formatMoney(tx.amount, currency)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
