import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, RotateCw, CalendarDays, ShieldCheck, X } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { buildWeeklySpendingSeries, formatMoney } from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';
import AnimatedNumber from '../common/AnimatedNumber';

export default function PremiumCreditCard({ workspace, currency }) {
  const [flipped, setFlipped] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    const jsDay = new Date().getDay(); // 0 Sun .. 6 Sat
    return jsDay === 0 ? 6 : jsDay - 1;
  });
  const [showDayDrawer, setShowDayDrawer] = useState(false);

  const card = workspace?.card || {
    holder: 'SPENDX MEMBER',
    maskedNumber: '•••• •••• •••• 7741',
    expiry: '11/29',
    cvvPlaceholder: '•••',
    tier: 'SpendX Obsidian Metal',
    limit: 25000,
  };

  const weeklySeries = useMemo(
    () => buildWeeklySpendingSeries(workspace?.transactions || []),
    [workspace?.transactions]
  );

  const weeklyTotal = useMemo(
    () => weeklySeries.reduce((s, d) => s + d.amount, 0),
    [weeklySeries]
  );

  const selectedDay = weeklySeries[selectedDayIndex] || weeklySeries[0];
  const catMap = useMemo(
    () => Object.fromEntries((workspace?.categories || []).map((c) => [c.id, c])),
    [workspace?.categories]
  );

  const handleBarClick = (entry, index) => {
    setSelectedDayIndex(index);
    setShowDayDrawer(true);
  };

  return (
    <div className="glass-panel-gold flex flex-col justify-between rounded-3xl p-5 shadow-glass-dark">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6AD60]">
            Obsidian Card & Weekly Pulse
          </span>
          <h3 className="mt-0.5 font-display text-lg font-bold">{card.tier}</h3>
        </div>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="flex items-center gap-1.5 rounded-full border border-[#D6AD60]/30 bg-black/15 px-3 py-1.5 text-xs font-semibold text-[#F4D58D] transition hover:border-[#F4D58D] dark:bg-black/35"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>{flipped ? 'Front' : 'Flip 3D'}</span>
        </button>
      </div>

      {/* Interactive 3D Flippable Card */}
      <div
        onClick={() => setFlipped((f) => !f)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        className="perspective-1200 group mx-auto w-full max-w-[400px] cursor-pointer select-none"
      >
        <div
          className={`preserve-3d relative h-52 w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* FRONT SIDE */}
          <div className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#D6AD60]/45 bg-gradient-to-br from-[#08070D] via-[#1B0E35] to-[#0E0A19] p-5 text-white shadow-[0_20px_45px_-12px_rgba(112,41,217,0.55)]">
            {/* Ambient holographic sheen */}
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full opacity-35 blur-2xl"
              style={{ background: 'radial-gradient(circle, #D6AD60 0%, #7029D9 60%, transparent 100%)' }}
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_25%,rgba(244,213,141,0.09)_45%,transparent_65%)]" />

            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D6AD60]/50 bg-[#7029D9]/40">
                  <span className="gold-gradient-text font-display text-xs font-bold">SX</span>
                </div>
                <span className="font-display text-base font-bold tracking-wider">
                  Spend<span className="gold-gradient-text">X</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Wifi className="h-4 w-4 rotate-90 text-[#F4D58D]/80" />
                <span className="rounded-full border border-[#D6AD60]/40 bg-[#D6AD60]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#F4D58D]">
                  Obsidian
                </span>
              </div>
            </div>

            {/* EMV Gold Chip */}
            <div className="relative z-10 flex items-center gap-4">
              <div className="h-9 w-12 rounded-md border border-[#F4D58D]/70 bg-gradient-to-br from-[#F4D58D] via-[#D6AD60] to-[#8E6822] p-1 shadow-inner">
                <div className="grid h-full w-full grid-cols-3 gap-0.5 opacity-60">
                  <div className="rounded-sm border border-[#08070D]/50" />
                  <div className="rounded-sm border border-[#08070D]/50" />
                  <div className="rounded-sm border border-[#08070D]/50" />
                </div>
              </div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#A5A0B2]">
                Click card to flip
              </span>
            </div>

            {/* Masked Card Number & Footer */}
            <div className="relative z-10">
              <p className="font-mono text-lg font-semibold tracking-[0.22em] text-[#F4D58D] sm:text-xl">
                {card.maskedNumber}
              </p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="block text-[9px] uppercase tracking-widest text-[#A5A0B2]">
                    Cardholder
                  </span>
                  <span className="font-semibold tracking-wider text-white">{card.holder}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] uppercase tracking-widest text-[#A5A0B2]">
                    Status
                  </span>
                  <span className="font-semibold text-emerald-400">Protected</span>
                </div>
              </div>
            </div>
          </div>

          {/* BACK SIDE */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#D6AD60]/45 bg-gradient-to-br from-[#120A24] via-[#08070D] to-[#1D1038] py-4 text-white shadow-[0_20px_45px_-12px_rgba(214,173,96,0.35)]">
            {/* Magnetic Strip */}
            <div className="h-10 w-full bg-gradient-to-r from-[#040307] via-[#261B3B] to-[#040307]" />

            <div className="px-5">
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <div>
                  <span className="block text-[9px] uppercase tracking-widest text-[#A5A0B2]">
                    Authorized Holder
                  </span>
                  <span className="font-display text-sm font-semibold tracking-wider text-white">
                    {card.holder}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div>
                    <span className="block text-[9px] uppercase tracking-widest text-[#A5A0B2]">
                      Valid Thru
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#F4D58D]">{card.expiry}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-widest text-[#A5A0B2]">
                      CVV
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#F4D58D]">
                      {card.cvvPlaceholder || '•••'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-[#A5A0B2]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#D6AD60]" />
                  <span>Tokenized Vault Protection</span>
                </div>
                <span className="font-mono text-[#F4D58D]">
                  Limit {formatMoney(card.limit || 25000, currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Spending Bar Graph (Mon-Sun) */}
      <div className="mt-5 rounded-2xl border border-purple-500/15 bg-black/15 p-4 dark:bg-black/30">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
              Weekly Spending (Mon – Sun)
            </p>
            <p className="font-mono text-lg font-bold text-[#F4D58D]">
              <AnimatedNumber value={weeklyTotal} formatter={(v) => formatMoney(v, currency)} />
            </p>
          </div>
          <span className="rounded-full border border-[#D6AD60]/30 bg-[#D6AD60]/10 px-2.5 py-1 text-[11px] font-medium text-[#D6AD60]">
            Click a bar for daily transactions
          </span>
        </div>

        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklySeries} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#A5A0B2', fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#A5A0B2', fontSize: 10 }}
                tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(168, 85, 247, 0.08)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="rounded-xl border border-[#D6AD60]/40 bg-[#08070D]/95 px-3 py-2 text-xs text-white shadow-xl">
                      <p className="font-semibold text-[#F4D58D]">
                        {d.day} • {d.date}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold">
                        {formatMoney(d.amount, currency)}
                      </p>
                      <p className="text-[10px] text-[#A5A0B2]">
                        {d.transactions.length} expense{d.transactions.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="amount"
                radius={[8, 8, 4, 4]}
                onClick={handleBarClick}
                className="cursor-pointer"
              >
                {weeklySeries.map((entry, index) => {
                  const isSelected = index === selectedDayIndex;
                  return (
                    <Cell
                      key={entry.day}
                      fill={isSelected ? '#D6AD60' : '#7029D9'}
                      stroke={isSelected ? '#F4D58D' : '#A855F7'}
                      strokeWidth={isSelected ? 1.5 : 0.5}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Selected Day Transaction List */}
        <AnimatePresence>
          {showDayDrawer && selectedDay && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 overflow-hidden border-t border-purple-500/20 pt-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <CalendarDays className="h-3.5 w-3.5 text-[#D6AD60]" />
                  <span>
                    {selectedDay.day} ({selectedDay.date}) — {formatMoney(selectedDay.amount, currency)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDayDrawer(false)}
                  className="rounded-full p-1 text-[var(--sx-muted)] hover:text-[var(--sx-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {selectedDay.transactions.length === 0 ? (
                <p className="py-2 text-xs text-[var(--sx-muted)]">No expenses recorded on {selectedDay.day}.</p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {selectedDay.transactions.map((tx) => {
                    const cat = catMap[tx.categoryId];
                    const Icon = getCategoryIcon(cat?.icon);
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-black/15 px-3 py-2 text-xs dark:bg-black/35"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-7 w-7 items-center justify-center rounded-lg"
                            style={{ backgroundColor: `${cat?.color || '#A855F7'}22`, color: cat?.color || '#A855F7' }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <p className="font-semibold">{tx.name}</p>
                            <p className="text-[10px] text-[var(--sx-muted)]">
                              {cat?.name || 'Other'} • {tx.time || '—'}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-semibold text-rose-400">
                          -{formatMoney(tx.amount, currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
