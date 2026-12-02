import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  PiggyBank,
  Plus,
  Pencil,
  Trash2,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  PartyPopper,
  Calendar,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, toLocalDateKey } from '../../utils/finance';
import { CATEGORY_ICON_MAP, getCategoryIcon } from '../../utils/icons';

const GOAL_PRESETS = [
  { name: 'Emergency Fund', icon: 'Shield', color: '#A855F7' },
  { name: 'Buy an iPhone', icon: 'Sparkles', color: '#D6AD60' },
  { name: 'Buy a Laptop', icon: 'TrendingUp', color: '#38BDF8' },
  { name: 'Dream Vacation', icon: 'Plane', color: '#F4D58D' },
  { name: 'Buy a Motorcycle', icon: 'Car', color: '#FB7185' },
  { name: 'Education Fund', icon: 'GraduationCap', color: '#34D399' },
];

const COLORS = ['#D6AD60', '#A855F7', '#38BDF8', '#34D399', '#FB7185', '#F4D58D'];

function estimateCompletion(goal) {
  const remaining = Math.max(0, Number(goal.target) - Number(goal.saved));
  if (remaining <= 0) return 'Completed';
  const deposits = (goal.history || []).filter((h) => h.type === 'deposit');
  if (deposits.length >= 2) {
    const avgDeposit = deposits.reduce((s, d) => s + Number(d.amount || 0), 0) / deposits.length;
    if (avgDeposit > 0) {
      const monthsNeeded = Math.ceil(remaining / avgDeposit);
      const est = new Date();
      est.setMonth(est.getMonth() + monthsNeeded);
      return toLocalDateKey(est);
    }
  }
  return goal.deadline || 'Set contributions to estimate';
}

export default function SavingsGoalsView() {
  const {
    activeWorkspace,
    currency,
    addSavingsGoal,
    updateSavingsGoal,
    contributeToGoal,
    withdrawFromGoal,
    deleteSavingsGoal,
  } = useSpendX();

  const goals = activeWorkspace?.savingsGoals || [];
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [amountMap, setAmountMap] = useState({});
  const [historyGoalId, setHistoryGoalId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    target: '',
    saved: '0',
    deadline: toLocalDateKey(new Date(Date.now() + 90 * 86400000)),
    icon: 'PiggyBank',
    color: '#D6AD60',
    description: '',
  });

  const totalSaved = goals.reduce((s, g) => s + Number(g.saved || 0), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.target || Number(form.target) <= 0) return;
    if (editingId) {
      updateSavingsGoal(editingId, {
        name: form.name,
        target: Number(form.target),
        deadline: form.deadline,
        icon: form.icon,
        color: form.color,
        description: form.description,
      });
    } else {
      addSavingsGoal(form);
    }
    setEditingId(null);
    setShowForm(false);
    setForm({
      name: '',
      target: '',
      saved: '0',
      deadline: toLocalDateKey(new Date(Date.now() + 90 * 86400000)),
      icon: 'PiggyBank',
      color: '#D6AD60',
      description: '',
    });
  };

  const startEdit = (g) => {
    setEditingId(g.id);
    setForm({
      name: g.name,
      target: String(g.target),
      saved: String(g.saved),
      deadline: g.deadline || toLocalDateKey(new Date()),
      icon: g.icon || 'PiggyBank',
      color: g.color || '#D6AD60',
      description: g.description || '',
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Dedicated Wealth Buckets
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Savings Goals</h1>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setShowForm((v) => !v);
          }}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
        >
          <Plus className="h-4 w-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Overview Banner */}
      <div className="glass-panel-gold grid gap-4 rounded-3xl p-5 sm:grid-cols-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Total Saved Across Goals</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#F4D58D]">{formatMoney(totalSaved, currency)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Combined Targets</p>
          <p className="mt-1 font-mono text-2xl font-bold">{formatMoney(totalTarget, currency)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Overall Progress</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {totalTarget > 0 ? ((totalSaved / totalTarget) * 100).toFixed(1) : '0.0'}%
          </p>
        </div>
      </div>

      {/* Create / Edit Goal Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel-gold space-y-4 rounded-3xl p-5">
          {!editingId && (
            <div className="flex flex-wrap gap-1.5">
              {GOAL_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.name}
                  onClick={() => setForm((f) => ({ ...f, name: p.name, icon: p.icon, color: p.color }))}
                  className="rounded-full border border-purple-500/25 bg-black/15 px-3 py-1 text-[11px] font-semibold hover:border-[#D6AD60]"
                >
                  + {p.name}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Goal Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Emergency Fortress"
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Target Amount</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={form.target}
                onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
              />
            </div>
            {!editingId && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Opening Saved</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.saved}
                  onChange={(e) => setForm((f) => ({ ...f, saved: e.target.value }))}
                  className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Target Date</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Icon</label>
              <select
                value={form.icon}
                onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
              >
                {Object.keys(CATEGORY_ICON_MAP).map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Why this goal matters..."
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--sx-muted)]">Color:</span>
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className={`h-6 w-6 rounded-full ${form.color === c ? 'ring-2 ring-white scale-110' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-purple-500/25 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] px-5 py-2 text-xs font-bold text-white"
              >
                {editingId ? 'Save Goal' : 'Create Goal'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Swipeable on mobile / Grid on desktop */}
      <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible xl:grid-cols-3">
        {goals.length === 0 ? (
          <div className="glass-panel w-full rounded-3xl p-10 text-center text-xs text-[var(--sx-muted)] md:col-span-full">
            No savings goals yet. Create your first wealth target!
          </div>
        ) : (
          goals.map((g) => {
            const Icon = getCategoryIcon(g.icon);
            const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
            const remaining = Math.max(0, g.target - g.saved);
            const completed = g.saved >= g.target;
            const estDate = estimateCompletion(g);

            return (
              <motion.div
                key={g.id}
                layout
                className={`glass-panel relative min-w-[300px] snap-start overflow-hidden rounded-3xl p-5 md:min-w-0 ${
                  completed ? 'border-[#F4D58D] shadow-neon-gold' : ''
                }`}
              >
                {completed && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mb-3 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D6AD60]/25 to-emerald-500/20 px-3 py-1.5 text-xs font-bold text-[#F4D58D]"
                  >
                    <PartyPopper className="h-4 w-4 text-[#F4D58D]" />
                    <span>Goal 100% Completed!</span>
                  </motion.div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${g.color || '#D6AD60'}22`, color: g.color || '#D6AD60' }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold">{g.name}</h3>
                      <p className="text-[11px] text-[var(--sx-muted)]">Target: {g.deadline}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setHistoryGoalId((id) => (id === g.id ? null : g.id))}
                      className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                      title="Savings History"
                    >
                      <History className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => startEdit(g)}
                      className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteSavingsGoal(g.id)}
                      className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {g.description && <p className="mt-2 text-xs text-[var(--sx-muted)]">{g.description}</p>}

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <span className="font-mono text-xl font-bold text-[#F4D58D]">
                      {formatMoney(g.saved, currency)}
                    </span>
                    <span className="ml-1.5 text-xs text-[var(--sx-muted)]">
                      / {formatMoney(g.target, currency)}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-400">{pct.toFixed(1)}%</span>
                </div>

                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-purple-500/20">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, #7029D9, ${g.color || '#A855F7'}, #F4D58D)`,
                    }}
                  />
                </div>

                <div className="mt-2 flex flex-wrap justify-between gap-1 text-[11px] text-[var(--sx-muted)]">
                  <span>Remaining: {formatMoney(remaining, currency)}</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-[#D6AD60]" /> Est: {estDate}
                  </span>
                </div>

                {/* Add / Withdraw Controls */}
                <div className="mt-4 flex gap-1.5">
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Amount"
                    value={amountMap[g.id] || ''}
                    onChange={(e) => setAmountMap((m) => ({ ...m, [g.id]: e.target.value }))}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(amountMap[g.id]);
                      if (val > 0) {
                        contributeToGoal(g.id, val);
                        setAmountMap((m) => ({ ...m, [g.id]: '' }));
                      }
                    }}
                    className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-3 py-2 text-xs font-bold text-[#08070D]"
                    title="Add Money"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(amountMap[g.id]);
                      if (val > 0) {
                        withdrawFromGoal(g.id, val);
                        setAmountMap((m) => ({ ...m, [g.id]: '' }));
                      }
                    }}
                    className="flex items-center gap-1 rounded-xl border border-purple-500/30 px-2.5 py-2 text-xs font-semibold hover:border-rose-400 hover:text-rose-400"
                    title="Withdraw Money"
                  >
                    <ArrowUpFromLine className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Savings History Drawer */}
                {historyGoalId === g.id && (
                  <div className="mt-4 border-t border-purple-500/15 pt-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#D6AD60]">
                      Allocation History (Non-Expense)
                    </p>
                    {(g.history || []).length === 0 ? (
                      <p className="text-[11px] text-[var(--sx-muted)]">No history entries yet.</p>
                    ) : (
                      <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                        {g.history.map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between rounded-lg bg-black/20 px-2.5 py-1.5 text-[11px]"
                          >
                            <span>
                              {h.date} • {h.notes}
                            </span>
                            <span
                              className={`font-mono font-bold ${
                                h.type === 'deposit' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {h.type === 'deposit' ? '+' : '-'}
                              {formatMoney(h.amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
