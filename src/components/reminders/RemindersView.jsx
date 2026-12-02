import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Plus,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Pencil,
  Trash2,
  CalendarClock,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, toLocalDateKey } from '../../utils/finance';

const REMINDER_KINDS = [
  'Upcoming Bill',
  'Subscription Renewal',
  'Loan Payment',
  'Credit Card Due',
  'Rent Reminder',
  'Custom Reminder',
];

const KIND_STYLES = {
  'Upcoming Bill': { color: '#FBBF24', bg: 'rgba(251,191,36,0.14)' },
  'Subscription Renewal': { color: '#A855F7', bg: 'rgba(168,85,247,0.16)' },
  'Loan Payment': { color: '#38BDF8', bg: 'rgba(56,189,248,0.14)' },
  'Credit Card Due': { color: '#FB7185', bg: 'rgba(251,113,133,0.16)' },
  'Rent Reminder': { color: '#D6AD60', bg: 'rgba(214,173,96,0.16)' },
  'Custom Reminder': { color: '#34D399', bg: 'rgba(52,211,153,0.14)' },
};

export default function RemindersView() {
  const { activeWorkspace, currency, addReminder, updateReminder, toggleReminderComplete, deleteReminder } =
    useSpendX();
  const [filter, setFilter] = useState('active'); // active | overdue | completed | all
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    amount: '',
    kind: 'Upcoming Bill',
    dueDate: toLocalDateKey(new Date()),
    dueTime: '09:00',
    notes: '',
  });

  const reminders = activeWorkspace?.reminders || [];
  const todayKey = toLocalDateKey(new Date());

  const overdue = useMemo(
    () => reminders.filter((r) => !r.completed && r.dueDate < todayKey),
    [reminders, todayKey]
  );

  const displayed = useMemo(() => {
    const list = reminders.filter((r) => {
      if (filter === 'overdue') return !r.completed && r.dueDate < todayKey;
      if (filter === 'active') return !r.completed;
      if (filter === 'completed') return r.completed;
      return true;
    });
    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [reminders, filter, todayKey]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateReminder(editingId, { ...form, amount: Number(form.amount || 0) });
    } else {
      addReminder({ ...form, amount: Number(form.amount || 0) });
    }
    setEditingId(null);
    setForm({
      title: '',
      amount: '',
      kind: 'Upcoming Bill',
      dueDate: toLocalDateKey(new Date()),
      dueTime: '09:00',
      notes: '',
    });
    setShowForm(false);
  };

  const startEdit = (rem) => {
    setEditingId(rem.id);
    setForm({
      title: rem.title,
      amount: String(rem.amount || ''),
      kind: rem.kind,
      dueDate: rem.dueDate,
      dueTime: rem.dueTime || '09:00',
      notes: rem.notes || '',
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Obligations & Alerts
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Payment Reminders</h1>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setShowForm((v) => !v);
          }}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
        >
          <Plus className="h-4 w-4" />
          <span>New Reminder</span>
        </button>
      </div>

      {/* Overdue Alert Banner */}
      {overdue.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-400" />
            <div>
              <p className="text-sm font-bold text-rose-300">
                {overdue.length} Overdue Payment{overdue.length > 1 ? 's' : ''} Require Attention
              </p>
              <p className="text-xs text-rose-200/80">
                Total overdue: {formatMoney(overdue.reduce((s, r) => s + Number(r.amount || 0), 0), currency)}
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilter('overdue')}
            className="rounded-xl bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white"
          >
            View Overdue
          </button>
        </div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Reminder Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Amex Platinum Due"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Category</label>
            <select
              value={form.kind}
              onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              {REMINDER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Amount</label>
            <input
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Due Date</label>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Due Time</label>
            <input
              type="time"
              value={form.dueTime}
              onChange={(e) => setForm((f) => ({ ...f, dueTime: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Notes or payment account details..."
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
              {editingId ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'active', label: 'Upcoming & Active' },
          { key: 'overdue', label: `Overdue (${overdue.length})` },
          { key: 'completed', label: 'Completed' },
          { key: 'all', label: 'All' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === f.key
                ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white shadow-neon-purple'
                : 'glass-panel text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Reminder Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {displayed.length === 0 ? (
          <div className="glass-panel col-span-full rounded-3xl p-10 text-center text-xs text-[var(--sx-muted)]">
            No reminders in this view.
          </div>
        ) : (
          displayed.map((rem) => {
            const isOverdue = !rem.completed && rem.dueDate < todayKey;
            const style = KIND_STYLES[rem.kind] || KIND_STYLES['Custom Reminder'];
            return (
              <div
                key={rem.id}
                className={`glass-panel relative flex flex-col justify-between rounded-3xl p-5 transition ${
                  isOverdue ? 'border-rose-500/50 shadow-[0_0_25px_rgba(244,63,94,0.18)]' : ''
                } ${rem.completed ? 'opacity-65' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {rem.kind}
                    </span>

                    {isOverdue && (
                      <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-rose-400">
                        Overdue
                      </span>
                    )}
                  </div>

                  <h3 className={`mt-3 font-display text-base font-bold ${rem.completed ? 'line-through' : ''}`}>
                    {rem.title}
                  </h3>
                  <p className="mt-1 font-mono text-xl font-bold text-[#F4D58D]">
                    {formatMoney(rem.amount, currency)}
                  </p>
                  {rem.notes && <p className="mt-1.5 text-xs text-[var(--sx-muted)]">{rem.notes}</p>}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-purple-500/15 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--sx-muted)]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#D6AD60]" />
                    <span>
                      {rem.dueDate} • {rem.dueTime}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleReminderComplete(rem.id)}
                      className={`rounded-xl p-1.5 transition ${
                        rem.completed
                          ? 'text-emerald-400 hover:bg-emerald-500/15'
                          : 'text-[var(--sx-muted)] hover:text-emerald-400'
                      }`}
                      title={rem.completed ? 'Mark Incomplete' : 'Mark Completed'}
                    >
                      {rem.completed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => startEdit(rem)}
                      className="rounded-xl p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteReminder(rem.id)}
                      className="rounded-xl p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
