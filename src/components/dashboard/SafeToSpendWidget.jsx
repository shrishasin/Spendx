import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Pencil, Check, Sparkles, CalendarClock, PiggyBank, Wallet } from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { computeSafeToSpend, formatMoney } from '../../utils/finance';
import AnimatedNumber from '../common/AnimatedNumber';

export default function SafeToSpendWidget({ compact = false }) {
  const { appState, activeWorkspace, currency, updateReservedSavingsOverride } = useSpendX();
  const [editingReserve, setEditingReserve] = useState(false);
  const [reserveDraft, setReserveDraft] = useState('');

  const data = useMemo(
    () => computeSafeToSpend(activeWorkspace, appState?.profile),
    [activeWorkspace, appState?.profile]
  );

  const saveReserve = () => {
    updateReservedSavingsOverride(reserveDraft);
    setEditingReserve(false);
  };

  return (
    <div className="glass-panel-gold relative overflow-hidden rounded-3xl p-5 shadow-glass-dark">
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F4D58D 0%, #7029D9 65%, transparent 100%)' }}
      />

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6AD60]">
              Safe-to-Spend Engine
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-3">
            <p
              className={`font-display text-3xl font-bold tracking-tight sm:text-4xl ${
                data.safeToSpend < 0 ? 'text-rose-400' : 'gold-gradient-text'
              }`}
            >
              <AnimatedNumber value={data.safeToSpend} formatter={(v) => formatMoney(v, currency)} />
            </p>
            <span className="rounded-full border border-[#D6AD60]/35 bg-[#D6AD60]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4D58D]">
              {data.safePct}% discretionary
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--sx-muted)]">
            Discretionary liquidity after upcoming bills, savings reserve & commitments
          </p>
        </div>

        {/* Daily & Weekly Safe Limits */}
        <div className="flex gap-2.5">
          <div className="rounded-2xl border border-purple-500/20 bg-black/15 px-3.5 py-2 text-right dark:bg-black/35">
            <span className="block text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">
              Daily Limit
            </span>
            <span className="font-mono text-sm font-bold text-emerald-400">
              {formatMoney(data.dailyLimit, currency)}
            </span>
          </div>
          <div className="rounded-2xl border border-purple-500/20 bg-black/15 px-3.5 py-2 text-right dark:bg-black/35">
            <span className="block text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">
              Weekly Limit
            </span>
            <span className="font-mono text-sm font-bold text-[#F4D58D]">
              {formatMoney(data.weeklyLimit, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Animated Gold Progress Indicator */}
      <div className="relative z-10 mt-4">
        <div className="h-3 overflow-hidden rounded-full bg-purple-500/20">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(4, data.safePct))}%` }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{
              background:
                data.safeToSpend < 0
                  ? 'linear-gradient(90deg, #FB7185, #E11D48)'
                  : 'linear-gradient(90deg, #7029D9 0%, #A855F7 35%, #D6AD60 72%, #F4D58D 100%)',
            }}
          />
        </div>
      </div>

      {/* Breakdown Strip */}
      {!compact && (
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--sx-muted)]">
              <Wallet className="h-3.5 w-3.5 text-[#A855F7]" />
              <span>Available Balance</span>
            </div>
            <p className="mt-1 font-mono text-sm font-bold">{formatMoney(data.availableBalance, currency)}</p>
          </div>

          <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--sx-muted)]">
              <CalendarClock className="h-3.5 w-3.5 text-rose-400" />
              <span>Upcoming Bills</span>
            </div>
            <p className="mt-1 font-mono text-sm font-bold text-rose-400">
              -{formatMoney(data.upcomingBills, currency)}
            </p>
          </div>

          <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
            <div className="flex items-center justify-between text-[11px] text-[var(--sx-muted)]">
              <span className="flex items-center gap-1.5">
                <PiggyBank className="h-3.5 w-3.5 text-[#D6AD60]" />
                <span>Reserved Savings</span>
              </span>
              {!editingReserve && (
                <button
                  onClick={() => {
                    setReserveDraft(String(data.reservedSavings));
                    setEditingReserve(true);
                  }}
                  className="text-[var(--sx-muted)] hover:text-[#F4D58D]"
                  title="Adjust reserved savings"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
            {editingReserve ? (
              <div className="mt-1 flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  value={reserveDraft}
                  onChange={(e) => setReserveDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveReserve()}
                  className="w-20 rounded-lg border border-[#D6AD60]/50 bg-black/30 px-2 py-0.5 font-mono text-xs outline-none"
                  autoFocus
                />
                <button onClick={saveReserve} className="rounded-lg bg-[#D6AD60] p-1 text-[#08070D]">
                  <Check className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <p className="mt-1 font-mono text-sm font-bold text-[#F4D58D]">
                -{formatMoney(data.reservedSavings, currency)}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--sx-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Commitments</span>
            </div>
            <p className="mt-1 font-mono text-sm font-bold text-sky-400">
              -{formatMoney(data.requiredCommitments, currency)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
