import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { X, ArrowUpRight, ArrowDownRight, ArrowRightLeft } from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import {
  CURRENCY_CONFIG,
  convertAmount,
  formatMoney,
  getExchangeRate,
  toLocalDateKey,
} from '../../utils/finance';

const PAYMENT_METHODS = [
  'SpendX Card',
  'Debit Card',
  'Apple Pay',
  'Bank Transfer',
  'ACH Transfer',
  'Direct Deposit',
  'Cash',
  'Digital Wallet',
];

export default function TransactionModal({ open, onClose, initialTx = null, defaultDate = '' }) {
  const { activeWorkspace, currency: accountCurrency, addTransaction, updateTransaction } = useSpendX();
  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];

  const [form, setForm] = useState({
    name: '',
    amount: '',
    entryCurrency: accountCurrency,
    exchangeRate: '1',
    type: 'expense',
    categoryId: categories[0]?.id || '',
    walletId: wallets[0]?.id || '',
    paymentMethod: 'SpendX Card',
    date: defaultDate || toLocalDateKey(new Date()),
    time: '12:00',
    notes: '',
  });

  useEffect(() => {
    if (!open) return;
    if (initialTx) {
      const origCurr = initialTx.originalCurrency || accountCurrency;
      const origAmt = initialTx.originalAmount ?? initialTx.amount;
      const rate =
        initialTx.exchangeRate ?? getExchangeRate(origCurr, accountCurrency);
      setForm({
        name: initialTx.name || '',
        amount: String(origAmt || ''),
        entryCurrency: origCurr,
        exchangeRate: String(rate),
        type: initialTx.type || 'expense',
        categoryId: initialTx.categoryId || categories[0]?.id || '',
        walletId: initialTx.walletId || wallets[0]?.id || '',
        paymentMethod: initialTx.paymentMethod || 'SpendX Card',
        date: initialTx.date || toLocalDateKey(new Date()),
        time: initialTx.time || '12:00',
        notes: initialTx.notes || '',
      });
    } else {
      setForm({
        name: '',
        amount: '',
        entryCurrency: accountCurrency,
        exchangeRate: '1',
        type: 'expense',
        categoryId: categories[0]?.id || '',
        walletId: wallets[0]?.id || '',
        paymentMethod: 'SpendX Card',
        date: defaultDate || toLocalDateKey(new Date()),
        time: new Date().toTimeString().slice(0, 5),
        notes: '',
      });
    }
  }, [open, initialTx, defaultDate, categories, wallets, accountCurrency]);

  const isForeign = form.entryCurrency !== accountCurrency;
  const convertedAccountAmount = useMemo(() => {
    if (!form.amount) return 0;
    if (!isForeign) return Number(form.amount) || 0;
    return convertAmount(form.amount, form.entryCurrency, accountCurrency, form.exchangeRate);
  }, [form.amount, form.entryCurrency, form.exchangeRate, accountCurrency, isForeign]);

  if (!open) return null;

  const handleEntryCurrencyChange = (newCurr) => {
    const rate = getExchangeRate(newCurr, accountCurrency);
    setForm((f) => ({
      ...f,
      entryCurrency: newCurr,
      exchangeRate: String(rate),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const rawAmount = Number(form.amount);
    if (!form.name.trim() || !rawAmount || rawAmount <= 0) return;

    const finalAmount = isForeign ? convertedAccountAmount : Number(rawAmount.toFixed(2));
    const payload = {
      name: form.name,
      amount: finalAmount,
      originalAmount: rawAmount,
      originalCurrency: form.entryCurrency,
      exchangeRate: isForeign ? Number(form.exchangeRate) || getExchangeRate(form.entryCurrency, accountCurrency) : 1,
      type: form.type,
      categoryId: form.categoryId,
      walletId: form.walletId,
      paymentMethod: form.paymentMethod,
      date: form.date,
      time: form.time,
      notes: form.notes,
    };

    if (initialTx) {
      updateTransaction(initialTx.id, payload);
    } else {
      addTransaction(payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="glass-panel-gold w-full max-w-lg rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6AD60]">
              {activeWorkspace?.name} Ledger • Base {accountCurrency}
            </span>
            <h3 className="font-display text-xl font-bold">
              {initialTx ? 'Edit Transaction' : 'New Transaction'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-purple-500/25 p-2 text-[var(--sx-muted)] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-purple-500/20 bg-black/15 p-1 dark:bg-black/35">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: 'expense' }))}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                form.type === 'expense'
                  ? 'bg-gradient-to-r from-[#7029D9] to-rose-500 text-white shadow-md'
                  : 'text-[var(--sx-muted)]'
              }`}
            >
              <ArrowDownRight className="h-4 w-4" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: 'income' }))}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                form.type === 'income'
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-400 text-[#08070D] shadow-md'
                  : 'text-[var(--sx-muted)]'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Income</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                Transaction Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={form.type === 'income' ? 'e.g. Client Retainer' : 'e.g. Whole Foods Market'}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-black/35"
              />
            </div>

            {/* Amount + Currency Picker */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                Amount ({form.entryCurrency})
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3 py-2.5 font-mono text-sm font-bold outline-none focus:border-[#D6AD60] dark:bg-black/35"
                />
                <select
                  value={form.entryCurrency}
                  onChange={(e) => handleEntryCurrencyChange(e.target.value)}
                  aria-label="Entry Currency"
                  className="rounded-xl border border-[#D6AD60]/35 bg-black/15 px-2.5 py-2 text-xs font-bold text-[#F4D58D] outline-none focus:border-[#D6AD60] dark:bg-[#120B22]"
                >
                  {Object.keys(CURRENCY_CONFIG).map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-[#120B22]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Foreign Currency Conversion Preview & Editable Rate */}
            {isForeign && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D6AD60]/35 bg-[#D6AD60]/10 px-3.5 py-2.5 text-xs sm:col-span-2">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-[#F4D58D]" />
                  <span>
                    Recorded in {accountCurrency}:{' '}
                    <strong className="font-mono text-[#F4D58D]">
                      {formatMoney(convertedAccountAmount, accountCurrency)}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[var(--sx-muted)]">
                    1 {form.entryCurrency} =
                  </span>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={form.exchangeRate}
                    onChange={(e) => setForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                    className="w-20 rounded-lg border border-[#D6AD60]/40 bg-black/25 px-2 py-1 font-mono text-xs font-bold outline-none"
                  />
                  <span className="text-[11px] text-[var(--sx-muted)]">{accountCurrency}</span>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Wallet</label>
              <select
                value={form.walletId}
                onChange={(e) => setForm((f) => ({ ...f, walletId: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-[#120B22]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-[#120B22]"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-black/35"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Time</label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-black/35"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Optional memo or merchant details"
                className="w-full rounded-xl border border-purple-500/25 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#D6AD60] dark:bg-black/35"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-purple-500/25 px-4 py-2.5 text-xs font-semibold hover:bg-purple-500/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-6 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105"
            >
              {initialTx ? 'Save Changes' : 'Record Transaction'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
