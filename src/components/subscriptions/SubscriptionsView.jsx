import React, { useMemo, useState } from 'react';
import {
  Repeat,
  Plus,
  CheckCircle2,
  Pencil,
  Trash2,
  CalendarClock,
  PauseCircle,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { useSpendX } from '../../context/SpendXContext';
import {
  computeSubscriptionMetrics,
  formatMoney,
  getSubscriptionMonthlyAmount,
  toLocalDateKey,
} from '../../utils/finance';

const QUICK_PRESETS = [
  'Netflix',
  'Spotify',
  'YouTube Premium',
  'Amazon Prime',
  'Disney+ Hotstar',
  'Gym Membership',
  'Adobe / SaaS',
];

const FREQUENCIES = ['Monthly', 'Yearly', 'Quarterly', 'Weekly'];
const PAYMENT_METHODS = ['SpendX Card', 'Debit Card', 'Apple Pay', 'UPI / Auto-Pay', 'Bank Transfer'];

export default function SubscriptionsView() {
  const {
    activeWorkspace,
    currency,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    confirmSubscriptionRenewal,
  } = useSpendX();

  const subscriptions = activeWorkspace?.subscriptions || [];
  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];

  const [statusFilter, setStatusFilter] = useState('Active'); // Active | Cancelled | All
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    amount: '',
    frequency: 'Monthly',
    startDate: toLocalDateKey(new Date()),
    nextRenewalDate: toLocalDateKey(new Date()),
    paymentMethod: 'SpendX Card',
    categoryId: categories.find((c) => c.id === 'cat-subs')?.id || categories[0]?.id || '',
    walletId: wallets[0]?.id || '',
    status: 'Active',
    notes: '',
  });

  const metrics = useMemo(() => computeSubscriptionMetrics(subscriptions), [subscriptions]);
  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(
    () =>
      subscriptions
        .filter((s) => (statusFilter === 'All' ? true : s.status === statusFilter))
        .sort((a, b) => (a.nextRenewalDate || '').localeCompare(b.nextRenewalDate || '')),
    [subscriptions, statusFilter]
  );

  const chartData = useMemo(
    () =>
      subscriptions
        .filter((s) => s.status === 'Active')
        .map((s) => ({
          name: s.name.split(' ')[0],
          monthly: Number(getSubscriptionMonthlyAmount(s).toFixed(2)),
          color: catMap[s.categoryId]?.color || '#A855F7',
        })),
    [subscriptions, catMap]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.amount || Number(form.amount) <= 0) return;
    if (editingId) {
      updateSubscription(editingId, form);
    } else {
      addSubscription(form);
    }
    setEditingId(null);
    setShowForm(false);
    setForm((f) => ({ ...f, name: '', amount: '', notes: '' }));
  };

  const startEdit = (sub) => {
    setEditingId(sub.id);
    setForm({
      name: sub.name,
      amount: String(sub.amount),
      frequency: sub.frequency || 'Monthly',
      startDate: sub.startDate || toLocalDateKey(new Date()),
      nextRenewalDate: sub.nextRenewalDate || toLocalDateKey(new Date()),
      paymentMethod: sub.paymentMethod || 'SpendX Card',
      categoryId: sub.categoryId || categories[0]?.id || '',
      walletId: sub.walletId || wallets[0]?.id || '',
      status: sub.status || 'Active',
      notes: sub.notes || '',
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Repeat className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Recurring Commitments
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Subscription Manager</h1>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setShowForm((v) => !v);
          }}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subscription</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="glass-panel-gold rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Monthly Spend</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#F4D58D]">
            {formatMoney(metrics.monthlyTotal, currency)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Annual Projection</p>
          <p className="mt-1 font-mono text-2xl font-bold">{formatMoney(metrics.annualTotal, currency)}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Active Plans</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-400">{metrics.activeCount}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Upcoming (14d)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#A855F7]">
            {metrics.upcomingRenewals.length}
          </p>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel-gold space-y-4 rounded-3xl p-5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setForm((f) => ({ ...f, name: preset }))}
                className="rounded-full border border-purple-500/25 bg-black/15 px-3 py-1 text-[11px] font-semibold hover:border-[#D6AD60]"
              >
                + {preset}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Subscription Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Netflix Ultra HD"
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Amount ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Frequency</label>
              <select
                value={form.frequency}
                onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
              >
                {FREQUENCIES.map((fr) => (
                  <option key={fr} value={fr}>
                    {fr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Next Renewal</label>
              <input
                type="date"
                required
                value={form.nextRenewalDate}
                onChange={(e) => setForm((f) => ({ ...f, nextRenewalDate: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <input
                type="text"
                placeholder="Optional notes..."
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 rounded-xl border border-purple-500/25 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
              >
                {editingId ? 'Save Changes' : 'Save Subscription'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['Active', 'Cancelled', 'All'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white'
                  : 'glass-panel text-[var(--sx-muted)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-xs text-[var(--sx-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[#D6AD60]" />
          Recurring expenses are only posted when you click Confirm Renewal (duplicate-protected).
        </span>
      </div>

      {/* Main Split: Subscription Cards + Renewal Calendar / Analytics */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7">
          {filtered.length === 0 ? (
            <div className="glass-panel col-span-full rounded-3xl p-10 text-center text-xs text-[var(--sx-muted)]">
              No subscriptions in this view.
            </div>
          ) : (
            filtered.map((sub) => {
              const cat = catMap[sub.categoryId];
              const alreadyPosted = sub.lastPostedRenewalDate === sub.nextRenewalDate;
              return (
                <div
                  key={sub.id}
                  className={`glass-panel flex flex-col justify-between rounded-3xl p-4 transition ${
                    sub.status !== 'Active' ? 'opacity-65' : 'hover:border-[#D6AD60]/45'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: `${cat?.color || '#A855F7'}22`,
                            color: cat?.color || '#A855F7',
                          }}
                        >
                          {sub.frequency} • {cat?.name || 'Subscriptions'}
                        </span>
                        <h3 className="mt-2 font-display text-base font-bold">{sub.name}</h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            updateSubscription(sub.id, {
                              status: sub.status === 'Active' ? 'Cancelled' : 'Active',
                            })
                          }
                          className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                          title={sub.status === 'Active' ? 'Pause / Cancel' : 'Reactivate'}
                        >
                          {sub.status === 'Active' ? (
                            <PauseCircle className="h-4 w-4" />
                          ) : (
                            <PlayCircle className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => startEdit(sub)}
                          className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => deleteSubscription(sub.id)}
                          className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 font-mono text-2xl font-bold text-[#F4D58D]">
                      {formatMoney(sub.amount, currency)}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--sx-muted)]">
                      {sub.paymentMethod} • Next renewal: <strong>{sub.nextRenewalDate}</strong>
                    </p>
                  </div>

                  {sub.status === 'Active' && (
                    <button
                      onClick={() => confirmSubscriptionRenewal(sub.id)}
                      disabled={alreadyPosted}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D6AD60]/40 bg-[#D6AD60]/10 py-2 text-xs font-bold text-[#F4D58D] transition hover:bg-[#D6AD60] hover:text-[#08070D] disabled:opacity-45"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{alreadyPosted ? 'Renewal Recorded' : 'Confirm Renewal'}</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Analytics & Renewal Calendar */}
        <div className="space-y-6 xl:col-span-5">
          <div className="glass-panel rounded-3xl p-5">
            <h3 className="font-display text-base font-bold">Monthly Cost by Subscription</h3>
            <div className="mt-3 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fill: '#A5A0B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: '#A5A0B2', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#08070D',
                      border: '1px solid rgba(214,173,96,0.4)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(v) => [formatMoney(v, currency), 'Monthly Equivalent']}
                  />
                  <Bar dataKey="monthly" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#D6AD60]" />
              <h3 className="font-display text-base font-bold">Renewal Calendar</h3>
            </div>
            <div className="mt-3 space-y-2">
              {metrics.upcomingRenewals.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--sx-muted)]">
                  No renewals due in the next 14 days.
                </p>
              ) : (
                metrics.upcomingRenewals.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/15 px-3.5 py-2.5 text-xs dark:bg-black/30"
                  >
                    <div>
                      <p className="font-bold">{s.name}</p>
                      <p className="text-[10px] text-[var(--sx-muted)]">Renews {s.nextRenewalDate}</p>
                    </div>
                    <span className="font-mono font-bold text-[#F4D58D]">{formatMoney(s.amount, currency)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
