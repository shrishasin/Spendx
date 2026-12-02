import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Target, AlertTriangle, ShieldAlert, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, toLocalDateKey } from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';

export default function BudgetsView() {
  const {
    activeWorkspace,
    currency,
    updateMonthlyBudget,
    updateCategory,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
  } = useSpendX();

  const [monthlyInput, setMonthlyInput] = useState(String(activeWorkspace?.monthlyBudget || 4000));
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalForm, setGoalForm] = useState({ name: '', target: '', saved: '', deadline: '' });
  const [contribMap, setContribMap] = useState({});

  const ym = toLocalDateKey(new Date()).slice(0, 7);
  const transactions = activeWorkspace?.transactions || [];
  const categories = activeWorkspace?.categories || [];
  const goals = activeWorkspace?.savingsGoals || [];

  const monthExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(ym))
        .reduce((s, t) => s + Number(t.amount), 0),
    [transactions, ym]
  );

  const overallBudget = Number(activeWorkspace?.monthlyBudget || 0);
  const overallRemaining = overallBudget - monthExpenses;
  const overallPct = overallBudget > 0 ? (monthExpenses / overallBudget) * 100 : 0;

  const categoryBudgets = useMemo(() => {
    return categories.map((cat) => {
      const spent = transactions
        .filter((t) => t.type === 'expense' && t.categoryId === cat.id && t.date.startsWith(ym))
        .reduce((s, t) => s + Number(t.amount), 0);
      const pct = cat.budget > 0 ? (spent / cat.budget) * 100 : 0;
      const remaining = (cat.budget || 0) - spent;
      return { ...cat, spent, pct, remaining };
    });
  }, [categories, transactions, ym]);

  const alerts = categoryBudgets.filter((c) => c.budget > 0 && c.pct >= 80);

  const handleSaveMonthly = (e) => {
    e.preventDefault();
    updateMonthlyBudget(Number(monthlyInput || 0));
  };

  const handleCreateGoal = (e) => {
    e.preventDefault();
    if (!goalForm.name.trim() || !goalForm.target) return;
    addSavingsGoal({
      name: goalForm.name,
      target: Number(goalForm.target),
      saved: Number(goalForm.saved || 0),
      deadline: goalForm.deadline || toLocalDateKey(new Date()),
      color: '#D6AD60',
    });
    setGoalForm({ name: '', target: '', saved: '', deadline: '' });
    setShowGoalForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Guardrails & Wealth Targets
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Budgets & Savings Goals</h1>
        </div>
      </div>

      {/* Warning & Overspending Alerts */}
      {(overallPct >= 80 || alerts.length > 0) && (
        <div className="space-y-2">
          {overallPct >= 100 && (
            <div className="flex items-center gap-3 rounded-2xl border border-rose-500/45 bg-rose-500/15 p-3.5 text-xs text-rose-200">
              <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
              <span>
                <strong>Overspending Alert:</strong> Monthly spending ({formatMoney(monthExpenses, currency)}) has
                exceeded your workspace budget by {formatMoney(Math.abs(overallRemaining), currency)}.
              </span>
            </div>
          )}
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`flex items-center justify-between rounded-2xl border p-3.5 text-xs ${
                a.pct >= 100
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  : 'border-[#D6AD60]/40 bg-[#D6AD60]/10 text-[#F4D58D]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{a.name}:</strong> {a.pct.toFixed(0)}% used ({formatMoney(a.spent, currency)} of{' '}
                  {formatMoney(a.budget, currency)})
                </span>
              </div>
              <span className="font-mono font-bold">
                {a.remaining >= 0
                  ? `${formatMoney(a.remaining, currency)} left`
                  : `${formatMoney(Math.abs(a.remaining), currency)} over`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Overall Monthly Budget Planner Card */}
      <div className="glass-panel-gold rounded-3xl p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D6AD60]">
              Monthly Workspace Budget
            </span>
            <div className="mt-1 flex items-baseline gap-3">
              <h2 className="font-display text-3xl font-bold">{formatMoney(overallBudget, currency)}</h2>
              <span className={`text-xs font-semibold ${overallRemaining >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {overallRemaining >= 0
                  ? `${formatMoney(overallRemaining, currency)} remaining`
                  : `${formatMoney(Math.abs(overallRemaining), currency)} overspent`}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveMonthly} className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="50"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              className="w-36 rounded-xl border border-[#D6AD60]/40 bg-black/20 px-3 py-2 font-mono text-sm font-bold outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2 text-xs font-bold text-[#08070D]"
            >
              Update Limit
            </button>
          </form>
        </div>

        <div className="mt-5 h-3.5 overflow-hidden rounded-full bg-purple-500/20">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, overallPct)}%` }}
            transition={{ duration: 0.7 }}
            className="h-full rounded-full"
            style={{
              background:
                overallPct >= 100
                  ? 'linear-gradient(90deg, #FB7185, #E11D48)'
                  : 'linear-gradient(90deg, #7029D9, #A855F7, #D6AD60, #F4D58D)',
            }}
          />
        </div>
        <div className="mt-2 flex justify-between text-xs text-[var(--sx-muted)]">
          <span>Spent this month: {formatMoney(monthExpenses, currency)}</span>
          <span className="font-mono font-bold text-[#F4D58D]">{overallPct.toFixed(1)}%</span>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div className="glass-panel rounded-3xl p-5">
        <h3 className="font-display text-lg font-bold">Category Spending Limits</h3>
        <p className="text-xs text-[var(--sx-muted)]">Adjust individual category limits anytime</p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {categoryBudgets.map((cat) => {
            const Icon = getCategoryIcon(cat.icon);
            return (
              <div key={cat.id} className="rounded-2xl border border-purple-500/15 bg-black/15 p-4 dark:bg-black/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">{cat.name}</p>
                      <p className="text-[11px] text-[var(--sx-muted)]">
                        {formatMoney(cat.spent, currency)} spent
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--sx-muted)]">Limit:</span>
                    <input
                      type="number"
                      min="0"
                      step="25"
                      value={cat.budget}
                      onChange={(e) => updateCategory(cat.id, { budget: Number(e.target.value || 0) })}
                      className="w-24 rounded-lg border border-purple-500/25 bg-black/20 px-2 py-1 font-mono text-xs font-bold outline-none focus:border-[#D6AD60]"
                    />
                  </div>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-purple-500/15">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, cat.pct)}%` }}
                    className="h-full rounded-full"
                    style={{
                      background:
                        cat.pct >= 100
                          ? '#FB7185'
                          : cat.pct >= 80
                          ? 'linear-gradient(90deg, #D6AD60, #FBBF24)'
                          : 'linear-gradient(90deg, #7029D9, #A855F7, #D6AD60)',
                    }}
                  />
                </div>

                <div className="mt-1.5 flex justify-between text-[11px]">
                  <span className={cat.remaining < 0 ? 'font-semibold text-rose-400' : 'text-[var(--sx-muted)]'}>
                    {cat.remaining >= 0
                      ? `${formatMoney(cat.remaining, currency)} remaining`
                      : `${formatMoney(Math.abs(cat.remaining), currency)} over limit`}
                  </span>
                  <span className="font-mono font-semibold">{cat.pct.toFixed(0)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Savings Goals Section */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-[#D6AD60]" />
            <div>
              <h3 className="font-display text-lg font-bold">Savings Goals</h3>
              <p className="text-xs text-[var(--sx-muted)]">Track milestones and allocate contributions</p>
            </div>
          </div>

          <button
            onClick={() => setShowGoalForm((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] px-3.5 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Goal</span>
          </button>
        </div>

        {showGoalForm && (
          <form onSubmit={handleCreateGoal} className="mb-5 grid gap-3 rounded-2xl border border-[#D6AD60]/35 bg-black/20 p-4 sm:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Goal name"
              value={goalForm.name}
              onChange={(e) => setGoalForm((g) => ({ ...g, name: e.target.value }))}
              className="rounded-xl border border-purple-500/25 bg-black/20 px-3 py-2 text-xs outline-none sm:col-span-2"
            />
            <input
              type="number"
              required
              placeholder="Target amount"
              value={goalForm.target}
              onChange={(e) => setGoalForm((g) => ({ ...g, target: e.target.value }))}
              className="rounded-xl border border-purple-500/25 bg-black/20 px-3 py-2 font-mono text-xs outline-none"
            />
            <input
              type="date"
              value={goalForm.deadline}
              onChange={(e) => setGoalForm((g) => ({ ...g, deadline: e.target.value }))}
              className="rounded-xl border border-purple-500/25 bg-black/20 px-3 py-2 text-xs outline-none"
            />
            <button type="submit" className="rounded-xl bg-[#D6AD60] py-2 text-xs font-bold text-[#08070D]">
              Create Goal
            </button>
          </form>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {goals.length === 0 ? (
            <p className="col-span-full py-6 text-center text-xs text-[var(--sx-muted)]">
              No savings goals yet. Create one to start tracking!
            </p>
          ) : (
            goals.map((g) => {
              const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
              return (
                <div key={g.id} className="rounded-2xl border border-purple-500/20 bg-black/15 p-4 dark:bg-black/30">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-display text-sm font-bold">{g.name}</h4>
                      <p className="text-[11px] text-[var(--sx-muted)]">Target date: {g.deadline}</p>
                    </div>
                    <button
                      onClick={() => deleteSavingsGoal(g.id)}
                      className="text-[var(--sx-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-3 font-mono text-base font-bold text-[#F4D58D]">
                    {formatMoney(g.saved, currency)}{' '}
                    <span className="text-xs font-normal text-[var(--sx-muted)]">
                      / {formatMoney(g.target, currency)}
                    </span>
                  </p>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-purple-500/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7029D9] via-[#A855F7] to-[#F4D58D]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex gap-1.5">
                    <input
                      type="number"
                      min="1"
                      placeholder="Add amount"
                      value={contribMap[g.id] || ''}
                      onChange={(e) => setContribMap((m) => ({ ...m, [g.id]: e.target.value }))}
                      className="w-full rounded-lg border border-purple-500/25 bg-black/20 px-2.5 py-1 font-mono text-xs outline-none"
                    />
                    <button
                      onClick={() => {
                        const val = Number(contribMap[g.id]);
                        if (val > 0) {
                          contributeToGoal(g.id, val);
                          setContribMap((m) => ({ ...m, [g.id]: '' }));
                        }
                      }}
                      className="rounded-lg bg-[#D6AD60] px-3 py-1 text-xs font-bold text-[#08070D]"
                    >
                      +Fund
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
