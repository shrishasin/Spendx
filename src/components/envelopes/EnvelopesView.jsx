import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Plus, ArrowLeftRight, Pencil, Trash2, AlertTriangle, Check } from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { computeEnvelopeMetrics, formatMoney } from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';

export default function EnvelopesView() {
  const {
    activeWorkspace,
    currency,
    addEnvelope,
    updateEnvelope,
    deleteEnvelope,
    transferBetweenEnvelopes,
  } = useSpendX();

  const categories = activeWorkspace?.categories || [];
  const envelopes = useMemo(() => computeEnvelopeMetrics(activeWorkspace), [activeWorkspace]);

  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editAllocDraft, setEditAllocDraft] = useState('');

  const [form, setForm] = useState({
    name: '',
    categoryId: categories[0]?.id || '',
    allocated: '500',
    color: '#D6AD60',
    notes: '',
  });

  const [transfer, setTransfer] = useState({
    fromId: envelopes[0]?.id || '',
    toId: envelopes[1]?.id || '',
    amount: '',
  });

  const totalAllocated = envelopes.reduce((s, e) => s + Number(e.allocated || 0), 0);
  const totalSpent = envelopes.reduce((s, e) => s + Number(e.spent || 0), 0);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const cat = categories.find((c) => c.id === form.categoryId);
    addEnvelope({
      ...form,
      icon: cat?.icon || 'Layers',
      color: cat?.color || form.color,
    });
    setForm({ name: '', categoryId: categories[0]?.id || '', allocated: '500', color: '#D6AD60', notes: '' });
    setShowAdd(false);
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    transferBetweenEnvelopes(transfer);
    setTransfer((t) => ({ ...t, amount: '' }));
    setShowTransfer(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Zero-Leakage Spending Pockets
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Digital Money Envelopes</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {envelopes.length >= 2 && (
            <button
              onClick={() => {
                setTransfer({ fromId: envelopes[0].id, toId: envelopes[1].id, amount: '' });
                setShowTransfer((v) => !v);
              }}
              className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]/50"
            >
              <ArrowLeftRight className="h-4 w-4 text-[#A855F7]" />
              <span>Reallocate Funds</span>
            </button>
          )}
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
          >
            <Plus className="h-4 w-4" />
            <span>New Envelope</span>
          </button>
        </div>
      </div>

      {/* Allocation Summary */}
      <div className="glass-panel-gold grid gap-4 rounded-3xl p-5 sm:grid-cols-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Allocated Across Pockets</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#F4D58D]">{formatMoney(totalAllocated, currency)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Month Spend in Envelopes</p>
          <p className="mt-1 font-mono text-2xl font-bold">{formatMoney(totalSpent, currency)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Remaining Pocket Buffer</p>
          <p className={`mt-1 font-mono text-2xl font-bold ${totalAllocated - totalSpent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatMoney(totalAllocated - totalSpent, currency)}
          </p>
        </div>
      </div>

      {/* Transfer Between Envelopes */}
      {showTransfer && (
        <form onSubmit={handleTransfer} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-4">
          <select
            value={transfer.fromId}
            onChange={(e) => setTransfer((t) => ({ ...t, fromId: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
          >
            {envelopes.map((e) => (
              <option key={e.id} value={e.id}>
                From: {e.name}
              </option>
            ))}
          </select>
          <select
            value={transfer.toId}
            onChange={(e) => setTransfer((t) => ({ ...t, toId: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
          >
            {envelopes.map((e) => (
              <option key={e.id} value={e.id}>
                To: {e.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="Allocation amount"
            value={transfer.amount}
            onChange={(e) => setTransfer((t) => ({ ...t, amount: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
          >
            Transfer Allocation
          </button>
        </form>
      )}

      {/* Add Custom Envelope */}
      {showAdd && (
        <form onSubmit={handleAdd} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Envelope name (e.g. Dining Out)"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
          />
          <select
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                Linked: {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="10"
            required
            placeholder="Allocated budget"
            value={form.allocated}
            onChange={(e) => setForm((f) => ({ ...f, allocated: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] py-2 text-xs font-bold text-[#08070D]"
          >
            Create Envelope
          </button>
        </form>
      )}

      {/* 3D-Inspired Animated Envelopes Grid */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {envelopes.map((env) => {
          const Icon = getCategoryIcon(env.icon);
          const linkedCat = categories.find((c) => c.id === env.categoryId);
          return (
            <motion.div
              key={env.id}
              whileHover={{ y: -4, rotateX: 2 }}
              className={`glass-panel relative overflow-hidden rounded-3xl border p-5 shadow-glass-dark transition ${
                env.alertLevel === '100'
                  ? 'border-rose-500/60 shadow-[0_0_25px_rgba(244,63,94,0.22)]'
                  : env.alertLevel === '90'
                  ? 'border-amber-400/60'
                  : env.alertLevel === '80'
                  ? 'border-[#D6AD60]/60'
                  : ''
              }`}
            >
              {/* Decorative Envelope Flap Seal */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
                style={{
                  background: `linear-gradient(90deg, #7029D9, ${env.color || '#D6AD60'}, #F4D58D)`,
                }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10"
                    style={{ backgroundColor: `${env.color || '#A855F7'}22`, color: env.color || '#A855F7' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold">{env.name}</h3>
                    <p className="text-[11px] text-[var(--sx-muted)]">Category: {linkedCat?.name || 'Other'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingId(env.id);
                      setEditAllocDraft(String(env.allocated));
                    }}
                    className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteEnvelope(env.id)}
                    className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Allocation & Spent */}
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">
                    Remaining
                  </span>
                  <span
                    className={`font-mono text-2xl font-bold ${
                      env.remaining < 0 ? 'text-rose-400' : 'text-[#F4D58D]'
                    }`}
                  >
                    {formatMoney(env.remaining, currency)}
                  </span>
                </div>

                <div className="text-right">
                  {editingId === env.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={editAllocDraft}
                        onChange={(e) => setEditAllocDraft(e.target.value)}
                        className="w-20 rounded-lg border border-[#D6AD60]/50 bg-black/25 px-2 py-1 font-mono text-xs outline-none"
                      />
                      <button
                        onClick={() => {
                          updateEnvelope(env.id, { allocated: Number(editAllocDraft || 0) });
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#D6AD60] p-1 text-[#08070D]"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="block text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">
                        Allocated
                      </span>
                      <span className="font-mono text-sm font-bold">{formatMoney(env.allocated, currency)}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Animated Fill Gauge */}
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-purple-500/20">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, env.pct)}%` }}
                  className="h-full rounded-full"
                  style={{
                    background:
                      env.pct >= 100
                        ? '#FB7185'
                        : env.pct >= 80
                        ? 'linear-gradient(90deg, #D6AD60, #FBBF24)'
                        : `linear-gradient(90deg, #7029D9, ${env.color || '#A855F7'})`,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-[var(--sx-muted)]">Spent: {formatMoney(env.spent, currency)}</span>
                <span className="font-mono font-bold">{env.pct.toFixed(0)}%</span>
              </div>

              {env.alertLevel !== 'ok' && (
                <div
                  className={`mt-3 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
                    env.alertLevel === '100'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {env.alertLevel === '100'
                      ? '100%+ Overspent Alert'
                      : env.alertLevel === '90'
                      ? '90%+ Threshold Reached'
                      : '80%+ Utilization Notice'}
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
