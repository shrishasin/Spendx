import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, toLocalDateKey } from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function CalendarView() {
  const {
    activeWorkspace,
    currency,
    addScheduledTransaction,
    deleteScheduledTransaction,
    postScheduledTransaction,
  } = useSpendX();

  const today = new Date();
  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(toLocalDateKey(today));
  const [showScheduleForm, setShowScheduleForm] = useState(false);

  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];
  const transactions = activeWorkspace?.transactions || [];
  const scheduled = activeWorkspace?.scheduledTransactions || [];

  const [schedForm, setSchedForm] = useState({
    name: '',
    amount: '',
    type: 'expense',
    categoryId: categories[0]?.id || '',
    walletId: wallets[0]?.id || '',
    date: selectedDateKey,
    time: '09:00',
    recurrence: 'Monthly',
    notes: '',
  });

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(cursorYear, cursorMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const txByDate = useMemo(() => {
    const map = {};
    transactions.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    return map;
  }, [transactions]);

  const schedByDate = useMemo(() => {
    const map = {};
    scheduled.forEach((s) => {
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    });
    return map;
  }, [scheduled]);

  const monthPrefix = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}`;
  const monthSummary = useMemo(() => {
    const mTx = transactions.filter((t) => t.date.startsWith(monthPrefix));
    const income = mTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = mTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    const activeDays = new Set(mTx.map((t) => t.date)).size;
    const upcomingTotal = scheduled
      .filter((s) => s.date.startsWith(monthPrefix) && s.type === 'expense')
      .reduce((acc, s) => acc + Number(s.amount), 0);
    return { income, expense, net: income - expense, count: mTx.length, activeDays, upcomingTotal };
  }, [transactions, scheduled, monthPrefix]);

  const selectedDayTx = txByDate[selectedDateKey] || [];
  const selectedDaySched = schedByDate[selectedDateKey] || [];
  const dayIncome = selectedDayTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const dayExpense = selectedDayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  const shiftMonth = (delta) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const handleCreateSchedule = (e) => {
    e.preventDefault();
    if (!schedForm.name.trim() || !schedForm.amount) return;
    addScheduledTransaction({ ...schedForm, date: schedForm.date || selectedDateKey });
    setSchedForm((f) => ({ ...f, name: '', amount: '', notes: '' }));
    setShowScheduleForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Chronological Ledger
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Calendar & History</h1>
        </div>

        <button
          onClick={() => {
            setSchedForm((f) => ({ ...f, date: selectedDateKey }));
            setShowScheduleForm((v) => !v);
          }}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          <span>Schedule Transaction</span>
        </button>
      </div>

      {/* Add Scheduled Transaction Drawer */}
      {showScheduleForm && (
        <form onSubmit={handleCreateSchedule} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Title</label>
            <input
              type="text"
              required
              value={schedForm.name}
              onChange={(e) => setSchedForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Monthly Lease"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Amount</label>
            <input
              type="number"
              step="0.01"
              required
              value={schedForm.amount}
              onChange={(e) => setSchedForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Type</label>
            <select
              value={schedForm.type}
              onChange={(e) => setSchedForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Date</label>
            <input
              type="date"
              required
              value={schedForm.date}
              onChange={(e) => setSchedForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
            >
              Save Schedule
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Calendar + Monthly Summary / Selected Date History */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Calendar Grid */}
        <div className="glass-panel rounded-3xl p-5 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => shiftMonth(-1)}
                className="rounded-xl border border-purple-500/20 p-2 hover:border-[#D6AD60]/50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="min-w-[160px] text-center font-display text-lg font-bold">
                {MONTH_NAMES[cursorMonth]} {cursorYear}
              </h2>
              <button
                onClick={() => shiftMonth(1)}
                className="rounded-xl border border-purple-500/20 p-2 hover:border-[#D6AD60]/50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={cursorYear}
                onChange={(e) => setCursorYear(Number(e.target.value))}
                className="rounded-xl border border-purple-500/20 bg-black/10 px-2.5 py-1.5 text-xs font-semibold outline-none dark:bg-[#120B22]"
              >
                {[cursorYear - 2, cursorYear - 1, cursorYear, cursorYear + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  setCursorYear(today.getFullYear());
                  setCursorMonth(today.getMonth());
                  setSelectedDateKey(toLocalDateKey(today));
                }}
                className="rounded-xl border border-[#D6AD60]/35 px-3 py-1.5 text-xs font-semibold text-[#D6AD60]"
              >
                Today
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-16 rounded-xl sm:h-20" />;
              const dayTx = txByDate[cell.key] || [];
              const daySched = schedByDate[cell.key] || [];
              const hasInc = dayTx.some((t) => t.type === 'income');
              const hasExp = dayTx.some((t) => t.type === 'expense');
              const isSelected = cell.key === selectedDateKey;
              const isToday = cell.key === toLocalDateKey(today);

              return (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDateKey(cell.key)}
                  className={`relative flex h-16 flex-col items-start justify-between rounded-2xl border p-2 text-left transition sm:h-20 ${
                    isSelected
                      ? 'border-[#D6AD60] bg-gradient-to-br from-[#7029D9]/35 to-[#D6AD60]/20 shadow-neon-gold'
                      : 'border-purple-500/15 bg-black/10 hover:border-purple-500/40 dark:bg-black/25'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday ? 'bg-[#D6AD60] text-[#08070D]' : ''
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="flex flex-wrap items-center gap-1">
                    {hasInc && <span className="h-2 w-2 rounded-full bg-emerald-400" title="Income" />}
                    {hasExp && <span className="h-2 w-2 rounded-full bg-[#A855F7]" title="Expense" />}
                    {daySched.length > 0 && (
                      <span className="h-2 w-2 rounded-full bg-[#F4D58D] ring-2 ring-[#D6AD60]/40" title="Scheduled" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-[var(--sx-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#A855F7]" /> Expense
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F4D58D]" /> Scheduled
            </span>
          </div>
        </div>

        {/* Right Side: Monthly Summary + Selected Date History */}
        <div className="space-y-6 xl:col-span-5">
          {/* Monthly Financial Summary */}
          <div className="glass-panel-gold rounded-3xl p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6AD60]">
              Monthly Summary
            </span>
            <h3 className="mt-0.5 font-display text-lg font-bold">
              {MONTH_NAMES[cursorMonth]} {cursorYear}
            </h3>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                <p className="text-[11px] text-[var(--sx-muted)]">Monthly Income</p>
                <p className="mt-1 font-mono text-base font-bold text-emerald-400">
                  +{formatMoney(monthSummary.income, currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                <p className="text-[11px] text-[var(--sx-muted)]">Monthly Expenses</p>
                <p className="mt-1 font-mono text-base font-bold text-rose-400">
                  -{formatMoney(monthSummary.expense, currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                <p className="text-[11px] text-[var(--sx-muted)]">Net Cashflow</p>
                <p className="mt-1 font-mono text-base font-bold text-[#F4D58D]">
                  {formatMoney(monthSummary.net, currency, { showPlus: true })}
                </p>
              </div>
              <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3 dark:bg-black/30">
                <p className="text-[11px] text-[var(--sx-muted)]">Scheduled Outflow</p>
                <p className="mt-1 font-mono text-base font-bold text-[#A855F7]">
                  {formatMoney(monthSummary.upcomingTotal, currency)}
                </p>
              </div>
            </div>
          </div>

          {/* Selected Date Transactions & Totals */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6AD60]">
                  Selected Date
                </span>
                <h3 className="font-display text-lg font-bold">{selectedDateKey}</h3>
              </div>
              <div className="text-right font-mono text-xs">
                <p className="text-emerald-400">+{formatMoney(dayIncome, currency)}</p>
                <p className="text-rose-400">-{formatMoney(dayExpense, currency)}</p>
              </div>
            </div>

            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
              {selectedDayTx.length === 0 && selectedDaySched.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--sx-muted)]">
                  No recorded or scheduled activity on {selectedDateKey}.
                </p>
              ) : (
                <>
                  {selectedDaySched.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-2xl border border-[#D6AD60]/35 bg-[#D6AD60]/10 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 text-[#F4D58D]" />
                        <div>
                          <p className="font-bold">{s.name} (Scheduled)</p>
                          <p className="text-[10px] text-[var(--sx-muted)]">
                            {s.recurrence} • {s.time}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[#F4D58D]">
                          {formatMoney(s.amount, currency)}
                        </span>
                        <button
                          onClick={() => postScheduledTransaction(s)}
                          title="Post to ledger now"
                          className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 hover:bg-emerald-500/30"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => deleteScheduledTransaction(s.id)}
                          className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {selectedDayTx.map((tx) => {
                    const cat = catMap[tx.categoryId];
                    const Icon = getCategoryIcon(cat?.icon);
                    const isInc = tx.type === 'income';
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/15 px-3.5 py-2.5 text-xs dark:bg-black/30"
                      >
                        <div className="flex items-center gap-2.5">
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
                            <p className="font-semibold">{tx.name}</p>
                            <p className="text-[10px] text-[var(--sx-muted)]">
                              {cat?.name || 'Other'} • {tx.time}
                            </p>
                          </div>
                        </div>
                        <span className={`font-mono font-bold ${isInc ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isInc ? '+' : '-'}
                          {formatMoney(tx.amount, currency)}
                        </span>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>

          {/* Upcoming Scheduled Queue */}
          {scheduled.length > 0 && (
            <div className="glass-panel rounded-3xl p-5">
              <h4 className="font-display text-sm font-bold">All Upcoming Scheduled Items</h4>
              <div className="mt-3 space-y-2">
                {scheduled.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-black/10 px-3 py-2 text-xs dark:bg-black/25"
                  >
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-[10px] text-[var(--sx-muted)]">
                        {s.date} • {s.recurrence}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#F4D58D]">
                        {formatMoney(s.amount, currency)}
                      </span>
                      <button
                        onClick={() => postScheduledTransaction(s)}
                        className="rounded-lg bg-[#7029D9]/30 px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#7029D9]"
                      >
                        Post
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
