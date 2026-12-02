import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { computeNetWalletBalance, formatMoney } from '../../utils/finance';
import { getWalletIcon } from '../../utils/icons';

const WALLET_TYPES = [
  'Cash',
  'Bank Account',
  'Savings Account',
  'Credit Card',
  'Debit Card',
  'Digital Wallet',
  'Custom Wallet',
];

export default function WalletsView() {
  const { activeWorkspace, currency, addWallet, deleteWallet, transferBetweenWallets } = useSpendX();
  const wallets = activeWorkspace?.wallets || [];
  const transactions = activeWorkspace?.transactions || [];
  const categories = activeWorkspace?.categories || [];

  const [selectedWalletId, setSelectedWalletId] = useState(wallets[0]?.id || '');
  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  const [newWallet, setNewWallet] = useState({
    name: '',
    type: 'Bank Account',
    balance: '',
    institution: '',
    color: '#A855F7',
  });

  const [transfer, setTransfer] = useState({
    fromId: wallets[0]?.id || '',
    toId: wallets[1]?.id || '',
    amount: '',
    notes: '',
  });

  const netBalance = useMemo(() => computeNetWalletBalance(wallets), [wallets]);
  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  const walletFlows = useMemo(() => {
    const map = {};
    wallets.forEach((w) => (map[w.id] = { inflow: 0, outflow: 0, count: 0 }));
    transactions.forEach((t) => {
      if (!map[t.walletId]) return;
      map[t.walletId].count += 1;
      if (t.type === 'income') map[t.walletId].inflow += Number(t.amount);
      else map[t.walletId].outflow += Number(t.amount);
    });
    return map;
  }, [wallets, transactions]);

  const activeWallet = wallets.find((w) => w.id === selectedWalletId) || wallets[0];
  const activeWalletTx = useMemo(
    () =>
      transactions
        .filter((t) => t.walletId === activeWallet?.id)
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    [transactions, activeWallet?.id]
  );

  const handleAddWallet = (e) => {
    e.preventDefault();
    if (!newWallet.name.trim()) return;
    addWallet({ ...newWallet, balance: Number(newWallet.balance || 0) });
    setNewWallet({ name: '', type: 'Bank Account', balance: '', institution: '', color: '#A855F7' });
    setShowAdd(false);
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    if (!transfer.fromId || !transfer.toId || transfer.fromId === transfer.toId || !transfer.amount) return;
    transferBetweenWallets(transfer);
    setTransfer((t) => ({ ...t, amount: '', notes: '' }));
    setShowTransfer(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Multi-Vault Liquidity
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Wallets & Accounts</h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => {
              setTransfer((t) => ({
                ...t,
                fromId: wallets[0]?.id || '',
                toId: wallets[1]?.id || wallets[0]?.id || '',
              }));
              setShowTransfer((v) => !v);
            }}
            className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <ArrowLeftRight className="h-4 w-4 text-[#A855F7]" />
            <span>Transfer Funds</span>
          </button>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
          >
            <Plus className="h-4 w-4" />
            <span>Add Wallet</span>
          </button>
        </div>
      </div>

      {/* Net Balance Banner */}
      <div className="glass-panel-gold flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D6AD60]">
            Total Net Balance Across {wallets.length} Wallets
          </p>
          <p className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            {formatMoney(netBalance, currency)}
          </p>
        </div>
        <p className="max-w-xs text-xs text-[var(--sx-muted)]">
          Asset accounts add to your net liquidity while Credit Card balances represent current revolving statement dues.
        </p>
      </div>

      {/* Transfer Drawer */}
      {showTransfer && (
        <form onSubmit={handleTransfer} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">From Wallet</label>
            <select
              value={transfer.fromId}
              onChange={(e) => setTransfer((t) => ({ ...t, fromId: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">To Wallet</label>
            <select
              value={transfer.toId}
              onChange={(e) => setTransfer((t) => ({ ...t, toId: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={transfer.amount}
              onChange={(e) => setTransfer((t) => ({ ...t, amount: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Memo</label>
            <input
              type="text"
              value={transfer.notes}
              onChange={(e) => setTransfer((t) => ({ ...t, notes: e.target.value }))}
              placeholder="e.g. Card payment"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
            >
              Execute Transfer
            </button>
          </div>
        </form>
      )}

      {/* Add Wallet Drawer */}
      {showAdd && (
        <form onSubmit={handleAddWallet} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Wallet Name</label>
            <input
              type="text"
              required
              value={newWallet.name}
              onChange={(e) => setNewWallet((w) => ({ ...w, name: e.target.value }))}
              placeholder="e.g. Amex Gold"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Type</label>
            <select
              value={newWallet.type}
              onChange={(e) => setNewWallet((w) => ({ ...w, type: e.target.value }))}
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              {WALLET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Opening Balance</label>
            <input
              type="number"
              step="0.01"
              value={newWallet.balance}
              onChange={(e) => setNewWallet((w) => ({ ...w, balance: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Institution</label>
            <input
              type="text"
              value={newWallet.institution}
              onChange={(e) => setNewWallet((w) => ({ ...w, institution: e.target.value }))}
              placeholder="Bank / Provider"
              className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] py-2 text-xs font-bold text-[#08070D]"
            >
              Create Wallet
            </button>
          </div>
        </form>
      )}

      {/* Wallets Grid + Selected Wallet History */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7">
          {wallets.map((w) => {
            const Icon = getWalletIcon(w.type);
            const flow = walletFlows[w.id] || { inflow: 0, outflow: 0, count: 0 };
            const selected = activeWallet?.id === w.id;
            return (
              <div
                key={w.id}
                onClick={() => setSelectedWalletId(w.id)}
                className={`glass-panel cursor-pointer rounded-3xl p-5 transition ${
                  selected ? 'border-[#D6AD60] shadow-neon-gold' : 'hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${w.color || '#A855F7'}24`, color: w.color || '#A855F7' }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-base font-bold">{w.name}</p>
                      <p className="text-[11px] text-[var(--sx-muted)]">
                        {w.type} • {w.institution || 'SpendX'}
                      </p>
                    </div>
                  </div>
                  {wallets.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteWallet(w.id);
                      }}
                      className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-4 font-mono text-2xl font-bold">
                  {w.type === 'Credit Card' ? '-' : ''}
                  {formatMoney(w.balance, currency)}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-purple-500/15 pt-3 text-xs">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <ArrowUpRight className="h-3.5 w-3.5" />+{formatMoney(flow.inflow, currency)}
                  </span>
                  <span className="flex items-center gap-1 text-rose-400">
                    <ArrowDownRight className="h-3.5 w-3.5" />-{formatMoney(flow.outflow, currency)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Wallet History */}
        <div className="glass-panel rounded-3xl p-5 xl:col-span-5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6AD60]">
            Wallet Activity
          </span>
          <h3 className="mt-0.5 font-display text-lg font-bold">
            {activeWallet?.name || 'Select a Wallet'}
          </h3>

          <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {activeWalletTx.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--sx-muted)]">
                No transactions recorded on this wallet yet.
              </p>
            ) : (
              activeWalletTx.map((tx) => {
                const cat = catMap[tx.categoryId];
                const isInc = tx.type === 'income';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/15 px-3.5 py-2.5 text-xs dark:bg-black/30"
                  >
                    <div>
                      <p className="font-semibold">{tx.name}</p>
                      <p className="text-[10px] text-[var(--sx-muted)]">
                        {cat?.name || 'Other'} • {tx.date}
                      </p>
                    </div>
                    <span className={`font-mono font-bold ${isInc ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isInc ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
