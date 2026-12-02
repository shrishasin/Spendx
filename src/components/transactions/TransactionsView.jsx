import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  ArrowUpDown,
  Receipt,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { exportTransactionsCsv, formatMoney } from '../../utils/finance';
import { getCategoryIcon } from '../../utils/icons';
import TransactionModal from './TransactionModal';

export default function TransactionsView() {
  const { activeWorkspace, currency, deleteTransaction, globalSearch } = useSpendX();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | income | expense
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc'); // date-desc | date-asc | amount-desc | amount-asc
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  const transactions = activeWorkspace?.transactions || [];
  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);
  const walMap = useMemo(() => Object.fromEntries(wallets.map((w) => [w.id, w])), [wallets]);

  const query = (search || globalSearch || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
      if (walletFilter !== 'all' && t.walletId !== walletFilter) return false;
      if (query) {
        const catName = catMap[t.categoryId]?.name?.toLowerCase() || '';
        const walName = walMap[t.walletId]?.name?.toLowerCase() || '';
        const hay = `${t.name} ${t.notes || ''} ${t.paymentMethod || ''} ${catName} ${walName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'date-desc') return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
      if (sortBy === 'date-asc') return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      if (sortBy === 'amount-desc') return Number(b.amount) - Number(a.amount);
      return Number(a.amount) - Number(b.amount);
    });
  }, [transactions, typeFilter, categoryFilter, walletFilter, query, sortBy, catMap, walMap]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Ledger & Cashflow
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Transactions</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => exportTransactionsCsv(filtered, categories, wallets, currency)}
            className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition hover:border-[#D6AD60]/50"
          >
            <Download className="h-4 w-4 text-[#D6AD60]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-panel rounded-2xl p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Filtered Income</p>
          <p className="mt-1 font-mono text-base font-bold text-emerald-400 sm:text-lg">
            +{formatMoney(totals.income, currency)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Filtered Expenses</p>
          <p className="mt-1 font-mono text-base font-bold text-rose-400 sm:text-lg">
            -{formatMoney(totals.expense, currency)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Net Flow</p>
          <p className="mt-1 font-mono text-base font-bold text-[#F4D58D] sm:text-lg">
            {formatMoney(totals.net, currency, { showPlus: true })}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-panel grid gap-3 rounded-3xl p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sx-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, notes, method..."
            className="w-full rounded-xl border border-purple-500/20 bg-black/10 py-2.5 pl-10 pr-3 text-xs outline-none focus:border-[#D6AD60] dark:bg-black/30"
          />
        </div>

        <div className="flex gap-1 rounded-xl border border-purple-500/20 bg-black/10 p-1 md:col-span-2 dark:bg-black/30">
          {['all', 'income', 'expense'].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize transition ${
                typeFilter === t
                  ? 'bg-[#7029D9] text-white'
                  : 'text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-purple-500/20 bg-black/10 px-3 py-2 text-xs font-semibold outline-none md:col-span-2 dark:bg-[#120B22]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="rounded-xl border border-purple-500/20 bg-black/10 px-3 py-2 text-xs font-semibold outline-none md:col-span-2 dark:bg-[#120B22]"
        >
          <option value="all">All Wallets</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 rounded-xl border border-purple-500/20 bg-black/10 px-3 py-2 md:col-span-2 dark:bg-[#120B22]">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#D6AD60]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold outline-none dark:bg-[#120B22]"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>
      </div>

      {/* Transactions List */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold">No matching transactions found</p>
            <p className="mt-1 text-xs text-[var(--sx-muted)]">
              Try adjusting your filters or record a new transaction.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-purple-500/15">
            {filtered.map((tx) => {
              const cat = catMap[tx.categoryId];
              const wal = walMap[tx.walletId];
              const Icon = getCategoryIcon(cat?.icon);
              const isInc = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-purple-500/5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10"
                      style={{
                        backgroundColor: isInc ? 'rgba(52,211,153,0.16)' : `${cat?.color || '#A855F7'}22`,
                        color: isInc ? '#34D399' : cat?.color || '#A855F7',
                      }}
                    >
                      {isInc ? <ArrowUpRight className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold">{tx.name}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isInc
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-purple-500/20 text-[#A855F7]'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--sx-muted)]">
                        {cat?.name || 'Other'} • {wal?.name || 'Primary'} • {tx.paymentMethod || 'Card'} •{' '}
                        {tx.date} {tx.time}
                      </p>
                      {tx.notes && <p className="mt-1 text-[11px] italic text-[var(--sx-muted)]">{tx.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <span
                        className={`block font-mono text-base font-bold ${
                          isInc ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {formatMoney(tx.amount, currency)}
                      </span>
                      {tx.originalCurrency && tx.originalCurrency !== currency && tx.originalAmount != null && (
                        <span className="block font-mono text-[10px] text-[#D6AD60]">
                          Orig: {formatMoney(tx.originalAmount, tx.originalCurrency)} ({tx.originalCurrency})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        className="rounded-xl p-2 text-[var(--sx-muted)] transition hover:bg-purple-500/15 hover:text-[#F4D58D]"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteTransaction(tx.id)}
                        className="rounded-xl p-2 text-[var(--sx-muted)] transition hover:bg-rose-500/15 hover:text-rose-400"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} initialTx={editingTx} />
    </div>
  );
}
