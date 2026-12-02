import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Target,
  ShieldCheck,
  Activity,
  Percent,
  Calendar,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  BellRing,
  Sparkles,
  Pencil,
  Check,
  Repeat,
  Layers,
  AlertTriangle,
  Users,
  BrainCircuit,
  ScanLine,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import {
  buildCategoryBreakdown,
  computeDashboardMetrics,
  computeEnvelopeMetrics,
  computeSplitGroupBalances,
  computeSubscriptionMetrics,
  detectSpendingAnomalies,
  formatMoney,
} from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';
import AnimatedNumber from '../common/AnimatedNumber';
import SpendingOrb3D from '../three/SpendingOrb3D';
import PremiumCreditCard from '../card/PremiumCreditCard';
import SafeToSpendWidget from './SafeToSpendWidget';

const DATE_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
  { key: 'custom', label: 'Custom Range' },
];

export default function DashboardView({ onOpenQuickAdd }) {
  const {
    activeWorkspace,
    currency,
    theme,
    dateRange,
    setDateRange,
    customRange,
    setCustomRange,
    setActivePage,
    updateMonthlyBudget,
  } = useSpendX();

  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        activeWorkspace,
        dateRange,
        customRange.start,
        customRange.end
      ),
    [activeWorkspace, dateRange, customRange]
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(activeWorkspace, metrics.filteredTransactions).slice(0, 5),
    [activeWorkspace, metrics.filteredTransactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...metrics.filteredTransactions]
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
        .slice(0, 6),
    [metrics.filteredTransactions]
  );

  const upcomingReminders = useMemo(
    () =>
      (activeWorkspace?.reminders || [])
        .filter((r) => !r.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [activeWorkspace?.reminders]
  );

  const catMap = useMemo(
    () => Object.fromEntries((activeWorkspace?.categories || []).map((c) => [c.id, c])),
    [activeWorkspace?.categories]
  );

  const subMetrics = useMemo(
    () => computeSubscriptionMetrics(activeWorkspace?.subscriptions || []),
    [activeWorkspace?.subscriptions]
  );
  const envelopes = useMemo(() => computeEnvelopeMetrics(activeWorkspace), [activeWorkspace]);
  const anomalies = useMemo(
    () => detectSpendingAnomalies(activeWorkspace).filter((a) => !a.dismissed),
    [activeWorkspace]
  );
  const splitSummary = useMemo(() => {
    let owe = 0;
    let owed = 0;
    (activeWorkspace?.splitGroups || []).forEach((g) => {
      const b = computeSplitGroupBalances(g);
      if (b.selfNet > 0.01) owed += b.selfNet;
      else if (b.selfNet < -0.01) owe += Math.abs(b.selfNet);
    });
    return { owe, owed, count: (activeWorkspace?.splitGroups || []).length };
  }, [activeWorkspace?.splitGroups]);
  const goals = activeWorkspace?.savingsGoals || [];

  const summaryCards = [
    {
      id: 'balance',
      label: 'Total Balance',
      value: metrics.totalBalance,
      fmt: (v) => formatMoney(v, currency),
      icon: Wallet,
      accent: 'from-[#7029D9]/30 to-[#D6AD60]/20',
      iconColor: 'text-[#F4D58D]',
      sub: `${activeWorkspace?.wallets?.length || 0} active wallets`,
    },
    {
      id: 'income',
      label: 'Total Income',
      value: metrics.totalIncome,
      fmt: (v) => formatMoney(v, currency),
      icon: TrendingUp,
      accent: 'from-emerald-500/20 to-teal-500/10',
      iconColor: 'text-emerald-400',
      sub: `In selected ${dateRange}`,
    },
    {
      id: 'expenses',
      label: 'Total Expenses',
      value: metrics.totalExpenses,
      fmt: (v) => formatMoney(v, currency),
      icon: TrendingDown,
      accent: 'from-rose-500/20 to-purple-500/15',
      iconColor: 'text-rose-400',
      sub: `${metrics.filteredTransactions.filter((t) => t.type === 'expense').length} transactions`,
    },
    {
      id: 'savings',
      label: 'Net Savings',
      value: metrics.savings,
      fmt: (v) => formatMoney(v, currency),
      icon: PiggyBank,
      accent: 'from-[#D6AD60]/25 to-[#7029D9]/20',
      iconColor: 'text-[#D6AD60]',
      sub: metrics.savings >= 0 ? 'Positive cashflow' : 'Deficit alert',
    },
    {
      id: 'budget',
      label: 'Monthly Budget',
      value: metrics.monthlyBudget,
      fmt: (v) => formatMoney(v, currency),
      icon: Target,
      accent: 'from-[#A855F7]/25 to-[#7029D9]/15',
      iconColor: 'text-[#A855F7]',
      editable: true,
      sub: `${metrics.budgetUtilization.toFixed(0)}% period utilized`,
    },
    {
      id: 'remaining',
      label: 'Remaining Budget',
      value: metrics.remainingBudget,
      fmt: (v) => formatMoney(v, currency),
      icon: ShieldCheck,
      accent: 'from-sky-500/20 to-[#7029D9]/15',
      iconColor: metrics.remainingBudget >= 0 ? 'text-sky-400' : 'text-rose-400',
      sub: metrics.remainingBudget >= 0 ? 'Safe allowance left' : 'Over target limit',
    },
    {
      id: 'rate',
      label: 'Savings Rate',
      value: metrics.savingsRate,
      fmt: (v) => `${v.toFixed(1)}%`,
      icon: Percent,
      accent: 'from-[#F4D58D]/20 to-emerald-500/15',
      iconColor: 'text-[#F4D58D]',
      sub: metrics.savingsRate >= 20 ? 'Exceeds 20% benchmark' : 'Target: 20%+',
    },
    {
      id: 'health',
      label: 'Financial Health',
      value: metrics.healthScore,
      fmt: (v) => `${Math.round(v)}/100`,
      icon: Activity,
      accent: 'from-[#7029D9]/30 to-emerald-500/15',
      iconColor: 'text-[#34D399]',
      badge: metrics.healthStatus,
      badgeColor: metrics.healthColor,
      sub: 'Live workspace score',
    },
  ];

  const saveMonthlyBudgetEdit = () => {
    const val = parseFloat(budgetDraft);
    if (!isNaN(val) && val >= 0) {
      updateMonthlyBudget(val);
    }
    setEditingBudget(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Hero Header & Date Filter Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              {activeWorkspace?.name} Workspace Overview
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            Command Center
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-panel flex flex-wrap items-center gap-1 rounded-2xl p-1">
            {DATE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setDateRange(opt.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  dateRange === opt.key
                    ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white shadow-neon-purple'
                    : 'text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActivePage('receipts')}
            className="glass-panel flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition hover:border-[#D6AD60]/50"
          >
            <ScanLine className="h-4 w-4 text-[#A855F7]" />
            <span className="hidden sm:inline">Scan Receipt</span>
          </button>

          <button
            onClick={() => onOpenQuickAdd?.()}
            className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Custom Date Range Pickers */}
      {dateRange === 'custom' && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-3.5"
        >
          <Calendar className="h-4 w-4 text-[#D6AD60]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
            Custom Window:
          </span>
          <input
            type="date"
            value={customRange.start}
            onChange={(e) => setCustomRange((prev) => ({ ...prev, start: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/10 px-3 py-1.5 text-xs outline-none dark:bg-black/35"
          />
          <span className="text-xs text-[var(--sx-muted)]">to</span>
          <input
            type="date"
            value={customRange.end}
            onChange={(e) => setCustomRange((prev) => ({ ...prev, end: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/10 px-3 py-1.5 text-xs outline-none dark:bg-black/35"
          />
        </motion.div>
      )}

      {/* 8 Financial Summary Cards — Swipeable on mobile, Grid on desktop */}
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 xl:grid-cols-4">
        {summaryCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              whileHover={{ y: -3 }}
              className="glass-panel group relative min-w-[240px] snap-start overflow-hidden rounded-2xl p-4 transition hover:border-[#D6AD60]/45 sm:min-w-0"
            >
              <div
                className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${card.accent} blur-xl transition group-hover:scale-125`}
              />
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/20 bg-black/10 dark:bg-black/35">
                  <Icon className={`h-5 w-5 ${card.iconColor}`} />
                </div>
                {card.badge && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: `${card.badgeColor}22`, color: card.badgeColor }}
                  >
                    {card.badge}
                  </span>
                )}
                {card.editable && !editingBudget && (
                  <button
                    onClick={() => {
                      setBudgetDraft(String(metrics.monthlyBudget));
                      setEditingBudget(true);
                    }}
                    className="rounded-lg p-1.5 text-[var(--sx-muted)] transition hover:bg-purple-500/15 hover:text-[#F4D58D]"
                    title="Edit Monthly Budget"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative z-10 mt-3.5">
                <p className="text-xs font-medium text-[var(--sx-muted)]">{card.label}</p>
                {card.editable && editingBudget ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="number"
                      value={budgetDraft}
                      onChange={(e) => setBudgetDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveMonthlyBudgetEdit()}
                      className="w-28 rounded-lg border border-[#D6AD60]/50 bg-black/20 px-2 py-1 font-mono text-sm font-bold outline-none"
                      autoFocus
                    />
                    <button
                      onClick={saveMonthlyBudgetEdit}
                      className="rounded-lg bg-[#D6AD60] p-1.5 text-[#08070D]"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 font-display text-2xl font-bold tracking-tight">
                    <AnimatedNumber value={card.value} formatter={card.fmt} />
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[var(--sx-muted)]">{card.sub}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 3D Spending Orb + Interactive Credit Card Section */}
      <SafeToSpendWidget />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <SpendingOrb3D
            workspace={activeWorkspace}
            currency={currency}
            theme={theme}
            externalRange={dateRange}
          />
        </div>
        <div className="xl:col-span-6">
          <PremiumCreditCard workspace={activeWorkspace} currency={currency} />
        </div>
      </div>

      {/* Bottom Telemetry Row: Top Categories, Recent Activity, Upcoming Reminders */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Category Spend Snapshot */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Top Spending Categories</h3>
            <button
              onClick={() => setActivePage('categories')}
              className="text-xs font-semibold text-[#D6AD60] hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="space-y-3.5">
            {categoryBreakdown.length === 0 || categoryBreakdown.every((c) => c.spent === 0) ? (
              <p className="py-8 text-center text-xs text-[var(--sx-muted)]">
                No expenses in this period yet.
              </p>
            ) : (
              categoryBreakdown.map((cat) => {
                const Icon = getCategoryIcon(cat.icon);
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-semibold">{cat.name}</span>
                      </div>
                      <span className="font-mono font-semibold">
                        {formatMoney(cat.spent, currency)}{' '}
                        <span className="text-[10px] text-[var(--sx-muted)]">({cat.share}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-purple-500/15">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, cat.budgetPct || cat.share)}%` }}
                        transition={{ duration: 0.6 }}
                        className="h-full rounded-full"
                        style={{
                          background:
                            cat.budgetPct >= 100
                              ? '#FB7185'
                              : `linear-gradient(90deg, ${cat.color}, #F4D58D)`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Recent Activity</h3>
            <button
              onClick={() => setActivePage('transactions')}
              className="text-xs font-semibold text-[#D6AD60] hover:underline"
            >
              View All
            </button>
          </div>

          <div className="space-y-2.5">
            {recentTransactions.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--sx-muted)]">
                No transactions found for this date window.
              </p>
            ) : (
              recentTransactions.map((tx) => {
                const cat = catMap[tx.categoryId];
                const Icon = getCategoryIcon(cat?.icon);
                const isInc = tx.type === 'income';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/10 px-3.5 py-2.5 transition hover:border-[#D6AD60]/35 dark:bg-black/25"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-xl"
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
                          {cat?.name || 'Other'} • {tx.date}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-sm font-bold">
                      {isInc ? (
                        <span className="text-emerald-400">+{formatMoney(tx.amount, currency)}</span>
                      ) : (
                        <span className="text-rose-400 flex items-center gap-0.5">
                          <ArrowDownRight className="h-3.5 w-3.5" />
                          {formatMoney(tx.amount, currency)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Upcoming Payment Reminders */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Payment Radar</h3>
            <button
              onClick={() => setActivePage('reminders')}
              className="text-xs font-semibold text-[#D6AD60] hover:underline"
            >
              All Bills
            </button>
          </div>

          <div className="space-y-2.5">
            {upcomingReminders.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--sx-muted)]">
                All bills and reminders cleared!
              </p>
            ) : (
              upcomingReminders.map((rem) => (
                <div
                  key={rem.id}
                  onClick={() => setActivePage('reminders')}
                  className="cursor-pointer rounded-2xl border border-purple-500/15 bg-black/10 p-3 transition hover:border-[#D6AD60]/40 dark:bg-black/25"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D6AD60]">
                      <BellRing className="h-3 w-3" />
                      {rem.kind}
                    </span>
                    <span className="font-mono text-xs font-bold">{formatMoney(rem.amount, currency)}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold">{rem.title}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--sx-muted)]">
                    Due {rem.dueDate} • {rem.dueTime}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Compact Advanced Feature Widgets Row */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {/* Savings Goals Widget */}
        <div className="glass-panel rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold">
              <PiggyBank className="h-4 w-4 text-[#D6AD60]" /> Savings Goals
            </span>
            <button onClick={() => setActivePage('goals')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
              View All
            </button>
          </div>
          {goals.length === 0 ? (
            <p className="py-4 text-xs text-[var(--sx-muted)]">No savings goals yet.</p>
          ) : (
            <div className="space-y-3">
              {goals.slice(0, 2).map((g) => {
                const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold truncate">{g.name}</span>
                      <span className="font-mono text-[#F4D58D]">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-purple-500/20">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#7029D9] to-[#F4D58D]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Subscriptions Widget */}
        <div className="glass-panel rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold">
              <Repeat className="h-4 w-4 text-[#A855F7]" /> Upcoming Subscriptions
            </span>
            <button onClick={() => setActivePage('subscriptions')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
              View All
            </button>
          </div>
          <p className="font-mono text-lg font-bold text-[#F4D58D]">
            {formatMoney(subMetrics.monthlyTotal, currency)}
            <span className="ml-1 text-[11px] font-normal text-[var(--sx-muted)]">/mo ({subMetrics.activeCount} active)</span>
          </p>
          <div className="mt-2.5 space-y-1.5">
            {subMetrics.upcomingRenewals.slice(0, 2).map((s) => (
              <div key={s.id} className="flex justify-between text-xs text-[var(--sx-muted)]">
                <span className="truncate">{s.name} ({s.nextRenewalDate})</span>
                <span className="font-mono font-semibold text-[var(--sx-text)]">{formatMoney(s.amount, currency)}</span>
              </div>
            ))}
            {subMetrics.upcomingRenewals.length === 0 && (
              <p className="text-xs text-[var(--sx-muted)]">No renewals due within 14 days.</p>
            )}
          </div>
        </div>

        {/* Digital Money Envelopes Widget */}
        <div className="glass-panel rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold">
              <Layers className="h-4 w-4 text-[#D6AD60]" /> Money Envelopes
            </span>
            <button onClick={() => setActivePage('envelopes')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
              View All
            </button>
          </div>
          {envelopes.length === 0 ? (
            <p className="py-4 text-xs text-[var(--sx-muted)]">No envelopes created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {envelopes.slice(0, 2).map((e) => (
                <div key={e.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{e.name}</span>
                    <span className={`font-mono ${e.pct >= 90 ? 'text-rose-400' : 'text-[#F4D58D]'}`}>
                      {formatMoney(e.remaining, currency)} left
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-purple-500/20">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, e.pct)}%`,
                        backgroundColor: e.pct >= 100 ? '#FB7185' : e.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Smart Alerts Widget */}
        <div className="glass-panel rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Smart Spending Alerts
            </span>
            <button onClick={() => setActivePage('anomalies')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
              View All
            </button>
          </div>
          {anomalies.length === 0 ? (
            <p className="py-4 text-xs text-emerald-400">Spending patterns look steady.</p>
          ) : (
            <div className="space-y-2">
              {anomalies.slice(0, 2).map((a) => (
                <div key={a.id} className="rounded-xl border border-purple-500/15 bg-black/15 px-3 py-2 text-xs dark:bg-black/30">
                  <p className="font-semibold truncate">{a.title}</p>
                  <p className="text-[10px] text-[var(--sx-muted)]">{a.severity}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shared Expense Balances Widget */}
        <div className="glass-panel rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold">
              <Users className="h-4 w-4 text-[#A855F7]" /> Split Bills Balance
            </span>
            <button onClick={() => setActivePage('splits')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
              <p className="text-[10px] uppercase text-[var(--sx-muted)]">Owed to You</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-emerald-400">
                +{formatMoney(splitSummary.owed, currency)}
              </p>
            </div>
            <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
              <p className="text-[10px] uppercase text-[var(--sx-muted)]">You Owe</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-rose-400">
                -{formatMoney(splitSummary.owe, currency)}
              </p>
            </div>
          </div>
        </div>

        {/* AI Financial Insights Widget */}
        <div className="glass-panel-gold flex flex-col justify-between rounded-3xl p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 font-display text-sm font-bold">
                <BrainCircuit className="h-4 w-4 text-[#D6AD60]" /> SpendX Intelligence
              </span>
              <button onClick={() => setActivePage('ai')} className="text-xs font-semibold text-[#D6AD60] hover:underline">
                Open AI
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--sx-muted)]">
              {categoryBreakdown[0]?.spent > 0
                ? `Top category is ${categoryBreakdown[0].name} (${categoryBreakdown[0].share}% of spend). Ask AI for tailored savings & affordability checks.`
                : 'Ask SpendX AI about your cashflow, subscriptions, or Safe-to-Spend allowance.'}
            </p>
          </div>
          <button
            onClick={() => setActivePage('ai')}
            className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
          >
            Ask Financial Assistant
          </button>
        </div>
      </div>
    </div>
  );
}
