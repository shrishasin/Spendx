import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Tags, Plus, Pencil, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, parseIsoDate } from '../../utils/finance';
import { CATEGORY_ICON_MAP, getCategoryIcon } from '../../utils/icons';

const PRESET_COLORS = ['#D6AD60', '#A855F7', '#38BDF8', '#34D399', '#F472B6', '#FBBF24', '#FB7185', '#818CF8'];

export default function CategoriesView() {
  const { activeWorkspace, currency, addCategory, updateCategory, deleteCategory } = useSpendX();
  const categories = activeWorkspace?.categories || [];
  const transactions = activeWorkspace?.transactions || [];

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    color: '#A855F7',
    icon: 'Layers',
    budget: '300',
  });

  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYM = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const categoryStats = useMemo(() => {
    return categories.map((cat) => {
      const curSpent = transactions
        .filter((t) => t.type === 'expense' && t.categoryId === cat.id && t.date.startsWith(curYM))
        .reduce((s, t) => s + Number(t.amount), 0);
      const prevSpent = transactions
        .filter((t) => t.type === 'expense' && t.categoryId === cat.id && t.date.startsWith(prevYM))
        .reduce((s, t) => s + Number(t.amount), 0);
      const pct = cat.budget > 0 ? (curSpent / cat.budget) * 100 : 0;
      const delta = prevSpent > 0 ? ((curSpent - prevSpent) / prevSpent) * 100 : curSpent > 0 ? 100 : 0;
      return {
        ...cat,
        curSpent: Number(curSpent.toFixed(2)),
        prevSpent: Number(prevSpent.toFixed(2)),
        pct,
        delta,
      };
    });
  }, [categories, transactions, curYM, prevYM]);

  const chartData = useMemo(
    () =>
      categoryStats
        .filter((c) => c.curSpent > 0 || c.prevSpent > 0)
        .slice(0, 8)
        .map((c) => ({
          name: c.name.split(' ')[0],
          'This Month': c.curSpent,
          'Last Month': c.prevSpent,
        })),
    [categoryStats]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingId) {
      updateCategory(editingId, { ...form, budget: Number(form.budget || 0) });
    } else {
      addCategory({ ...form, budget: Number(form.budget || 0) });
    }
    setEditingId(null);
    setForm({ name: '', color: '#A855F7', icon: 'Layers', budget: '300' });
    setShowForm(false);
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      color: cat.color || '#A855F7',
      icon: cat.icon || 'Layers',
      budget: String(cat.budget || 0),
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Tags className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Allocation & Tracking
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Categories</h1>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setShowForm((v) => !v);
          }}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
        >
          <Plus className="h-4 w-4" />
          <span>Custom Category</span>
        </button>
      </div>

      {/* Add/Edit Category Drawer */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel-gold space-y-4 rounded-3xl p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Category Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Wellness & Spa"
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Monthly Budget</label>
              <input
                type="number"
                min="0"
                step="10"
                value={form.budget}
                onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Icon</label>
              <select
                value={form.icon}
                onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
              >
                {Object.keys(CATEGORY_ICON_MAP).map((iconName) => (
                  <option key={iconName} value={iconName}>
                    {iconName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--sx-muted)]">Color:</span>
              {PRESET_COLORS.map((col) => (
                <button
                  type="button"
                  key={col}
                  onClick={() => setForm((f) => ({ ...f, color: col }))}
                  className={`h-6 w-6 rounded-full transition ${
                    form.color === col ? 'scale-110 ring-2 ring-white' : ''
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent"
              />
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
                {editingId ? 'Save Category' : 'Create Category'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Category Spending Over Time Chart */}
      <div className="glass-panel rounded-3xl p-5">
        <h3 className="font-display text-base font-bold">Category Spending Comparison (This Month vs Last Month)</h3>
        <div className="mt-3 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#A5A0B2', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: '#A5A0B2', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(12,8,22,0.95)',
                  border: '1px solid rgba(214,173,96,0.35)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(val) => formatMoney(val, currency)}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Last Month" fill="rgba(168,85,247,0.35)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="This Month" fill="#D6AD60" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categoryStats.map((cat) => {
          const Icon = getCategoryIcon(cat.icon);
          return (
            <div key={cat.id} className="glass-panel rounded-3xl p-4 transition hover:border-[#D6AD60]/45">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">{cat.name}</h4>
                    <p className="text-[11px] text-[var(--sx-muted)]">
                      Budget: {formatMoney(cat.budget, currency)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => startEdit(cat)}
                    className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {categories.length > 1 && (
                    <button
                      onClick={() => deleteCategory(cat.id)}
                      className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold">{formatMoney(cat.curSpent, currency)}</span>
                <span
                  className={`flex items-center gap-0.5 text-[11px] font-semibold ${
                    cat.delta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {cat.delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {cat.delta >= 0 ? '+' : ''}
                  {cat.delta.toFixed(0)}%
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-purple-500/15">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, cat.pct)}%` }}
                  className="h-full rounded-full"
                  style={{
                    background:
                      cat.pct >= 100
                        ? '#FB7185'
                        : `linear-gradient(90deg, ${cat.color}, #F4D58D)`,
                  }}
                />
              </div>

              <p className="mt-1.5 text-[11px] text-[var(--sx-muted)]">
                {cat.pct.toFixed(0)}% of monthly limit • Last mo: {formatMoney(cat.prevSpent, currency)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
