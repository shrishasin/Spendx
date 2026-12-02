import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Plus,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Receipt,
  Handshake,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { computeSplitGroupBalances, formatMoney, toLocalDateKey } from '../../utils/finance';

const GROUP_TYPES = ['Friends', 'Roommates', 'Family', 'Trips', 'Events', 'Custom'];

export default function SplitBillsView() {
  const {
    activeWorkspace,
    currency,
    createSplitGroup,
    deleteSplitGroup,
    addSplitExpense,
    recordSplitSettlement,
    deleteSplitExpense,
    pushToast,
  } = useSpendX();

  const groups = activeWorkspace?.splitGroups || [];
  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];

  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || '');
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);

  const [groupForm, setGroupForm] = useState({
    name: '',
    type: 'Friends',
    description: '',
    membersText: 'Alex, Maya, Noah',
  });

  const activeGroup = groups.find((g) => g.id === selectedGroupId) || groups[0] || null;
  const balances = useMemo(
    () => (activeGroup ? computeSplitGroupBalances(activeGroup) : null),
    [activeGroup]
  );

  const [expForm, setExpForm] = useState({
    title: '',
    amount: '',
    paidById: '',
    date: toLocalDateKey(new Date()),
    categoryId: categories[0]?.id || '',
    description: '',
    splitMode: 'equal', // equal | custom | percentage | shares
    participants: {},
    customValues: {},
    recordInLedger: false,
    walletId: wallets[0]?.id || '',
  });

  useEffect(() => {
    if (!activeGroup) return;
    const partMap = {};
    const valMap = {};
    const n = activeGroup.members.length || 1;
    activeGroup.members.forEach((m) => {
      partMap[m.id] = true;
      valMap[m.id] = expForm.splitMode === 'percentage' ? String((100 / n).toFixed(1)) : '1';
    });
    setExpForm((f) => ({
      ...f,
      paidById: activeGroup.members[0]?.id || '',
      participants: partMap,
      customValues: valMap,
    }));
  }, [activeGroup?.id]);

  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) return;
    const memberNames = groupForm.membersText.split(',').map((s) => s.trim()).filter(Boolean);
    createSplitGroup({
      name: groupForm.name,
      type: groupForm.type,
      description: groupForm.description,
      memberNames,
    });
    setGroupForm({ name: '', type: 'Friends', description: '', membersText: '' });
    setShowGroupForm(false);
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!activeGroup) return;
    const total = Number(expForm.amount);
    if (!expForm.title.trim() || !Number.isFinite(total) || total <= 0) return;

    const participatingMembers = activeGroup.members.filter((m) => expForm.participants[m.id]);
    if (participatingMembers.length === 0) {
      pushToast('Select at least one participant', 'warning');
      return;
    }

    let splits = [];
    if (expForm.splitMode === 'equal') {
      const share = Number((total / participatingMembers.length).toFixed(2));
      splits = participatingMembers.map((m, idx) => ({
        memberId: m.id,
        amount:
          idx === 0
            ? Number((total - share * (participatingMembers.length - 1)).toFixed(2))
            : share,
        value: Number((100 / participatingMembers.length).toFixed(1)),
      }));
    } else if (expForm.splitMode === 'custom') {
      const sum = participatingMembers.reduce(
        (s, m) => s + Number(expForm.customValues[m.id] || 0),
        0
      );
      if (Math.abs(sum - total) > 0.5) {
        pushToast(`Custom amounts sum (${sum.toFixed(2)}) must equal total (${total.toFixed(2)})`, 'warning');
        return;
      }
      splits = participatingMembers.map((m) => ({
        memberId: m.id,
        amount: Number(Number(expForm.customValues[m.id] || 0).toFixed(2)),
        value: Number(expForm.customValues[m.id] || 0),
      }));
    } else if (expForm.splitMode === 'percentage') {
      const sumPct = participatingMembers.reduce(
        (s, m) => s + Number(expForm.customValues[m.id] || 0),
        0
      );
      if (Math.abs(sumPct - 100) > 0.5) {
        pushToast(`Percentages must sum to 100% (currently ${sumPct.toFixed(1)}%)`, 'warning');
        return;
      }
      splits = participatingMembers.map((m) => {
        const pct = Number(expForm.customValues[m.id] || 0);
        return {
          memberId: m.id,
          amount: Number(((total * pct) / 100).toFixed(2)),
          value: pct,
        };
      });
    } else {
      // shares
      const totalShares = participatingMembers.reduce(
        (s, m) => s + Math.max(0, Number(expForm.customValues[m.id] || 1)),
        0
      );
      if (totalShares <= 0) {
        pushToast('Total shares must be greater than 0', 'warning');
        return;
      }
      splits = participatingMembers.map((m) => {
        const sh = Math.max(0, Number(expForm.customValues[m.id] || 1));
        return {
          memberId: m.id,
          amount: Number(((total * sh) / totalShares).toFixed(2)),
          value: sh,
        };
      });
    }

    addSplitExpense(
      activeGroup.id,
      {
        title: expForm.title,
        amount: total,
        paidById: expForm.paidById || activeGroup.members[0]?.id,
        date: expForm.date,
        categoryId: expForm.categoryId,
        description: expForm.description,
        splitMode: expForm.splitMode,
        splits,
      },
      expForm.recordInLedger,
      expForm.walletId
    );
    setExpForm((f) => ({ ...f, title: '', amount: '', description: '' }));
    setShowExpenseForm(false);
  };

  // Workspace-wide summary
  const globalSelfSummary = useMemo(() => {
    let owe = 0;
    let owed = 0;
    groups.forEach((g) => {
      const b = computeSplitGroupBalances(g);
      if (b.selfNet > 0.01) owed += b.selfNet;
      else if (b.selfNet < -0.01) owe += Math.abs(b.selfNet);
    });
    return { owe, owed };
  }, [groups]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Group Ledger & Settlements
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Split Bills & Shared Expenses</h1>
        </div>

        <button
          onClick={() => setShowGroupForm((v) => !v)}
          className="flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
        >
          <Plus className="h-4 w-4" />
          <span>New Group</span>
        </button>
      </div>

      {/* Overall Balance Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">You Are Owed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            +{formatMoney(globalSelfSummary.owed, currency)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">You Owe</p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-400">
            -{formatMoney(globalSelfSummary.owe, currency)}
          </p>
        </div>
        <div className="glass-panel-gold rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Active Groups</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F4D58D]">{groups.length}</p>
        </div>
      </div>

      {/* Create Group Form */}
      {showGroupForm && (
        <form onSubmit={handleCreateGroup} className="glass-panel-gold grid gap-3 rounded-3xl p-5 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Group name (e.g. Goa Trip)"
            value={groupForm.name}
            onChange={(e) => setGroupForm((g) => ({ ...g, name: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
          />
          <select
            value={groupForm.type}
            onChange={(e) => setGroupForm((g) => ({ ...g, type: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
          >
            {GROUP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Members (comma-separated, You auto-added)"
            value={groupForm.membersText}
            onChange={(e) => setGroupForm((g) => ({ ...g, membersText: e.target.value }))}
            className="rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] py-2 text-xs font-bold text-white"
          >
            Create Group
          </button>
        </form>
      )}

      {/* Group Selector Pills */}
      {groups.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {groups.map((g) => {
            const b = computeSplitGroupBalances(g);
            const active = activeGroup?.id === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setSelectedGroupId(g.id)}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#D6AD60] bg-gradient-to-r from-[#7029D9]/35 to-[#D6AD60]/20 text-white'
                    : 'glass-panel text-[var(--sx-muted)]'
                }`}
              >
                <span>{g.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                    b.selfNet > 0.01
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : b.selfNet < -0.01
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-white/10 text-[#A5A0B2]'
                  }`}
                >
                  {b.selfNet > 0.01
                    ? `+${formatMoney(b.selfNet, currency)}`
                    : b.selfNet < -0.01
                    ? `-${formatMoney(Math.abs(b.selfNet), currency)}`
                    : 'Settled'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Group Workspace */}
      {!activeGroup ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-xs text-[var(--sx-muted)]">
          No split groups yet. Click "New Group" to share expenses with friends, roommates, or family.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="glass-panel-gold flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6AD60]">
                {activeGroup.type} • {activeGroup.members.length} members
              </span>
              <h2 className="font-display text-xl font-bold">{activeGroup.name}</h2>
              {activeGroup.description && (
                <p className="text-xs text-[var(--sx-muted)]">{activeGroup.description}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="mr-2 text-right">
                <p className="text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">Total Group Spend</p>
                <p className="font-mono text-lg font-bold text-[#F4D58D]">
                  {formatMoney(balances.totalExpenses, currency)}
                </p>
              </div>
              <button
                onClick={() => setShowExpenseForm((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2 text-xs font-bold text-[#08070D]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Shared Expense</span>
              </button>
              <button
                onClick={() => deleteSplitGroup(activeGroup.id)}
                className="rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/10"
                title="Delete Group"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Add Shared Expense Form */}
          {showExpenseForm && (
            <form onSubmit={handleAddExpense} className="glass-panel-gold space-y-4 rounded-3xl p-5">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Expense Title</label>
                  <input
                    type="text"
                    required
                    value={expForm.title}
                    onChange={(e) => setExpForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Dinner at Nobu"
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                    Total Amount ({currency})
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={expForm.amount}
                    onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Paid By</label>
                  <select
                    value={expForm.paidById}
                    onChange={(e) => setExpForm((f) => ({ ...f, paidById: e.target.value }))}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
                  >
                    {activeGroup.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Date</label>
                  <input
                    type="date"
                    value={expForm.date}
                    onChange={(e) => setExpForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Category</label>
                  <select
                    value={expForm.categoryId}
                    onChange={(e) => setExpForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Split Method</label>
                  <div className="grid grid-cols-4 gap-1 rounded-xl border border-purple-500/20 bg-black/15 p-1">
                    {[
                      { k: 'equal', l: 'Equally' },
                      { k: 'custom', l: 'Custom' },
                      { k: 'percentage', l: '%' },
                      { k: 'shares', l: 'Shares' },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.k}
                        onClick={() => setExpForm((f) => ({ ...f, splitMode: opt.k }))}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                          expForm.splitMode === opt.k ? 'bg-[#7029D9] text-white' : 'text-[var(--sx-muted)]'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Participants & Split Values */}
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                {activeGroup.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 text-xs"
                  >
                    <label className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(expForm.participants[m.id])}
                        onChange={(e) =>
                          setExpForm((f) => ({
                            ...f,
                            participants: { ...f.participants, [m.id]: e.target.checked },
                          }))
                        }
                        className="accent-[#D6AD60]"
                      />
                      <span>{m.name}</span>
                    </label>

                    {expForm.splitMode !== 'equal' && expForm.participants[m.id] && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={expForm.customValues[m.id] || ''}
                        onChange={(e) =>
                          setExpForm((f) => ({
                            ...f,
                            customValues: { ...f.customValues, [m.id]: e.target.value },
                          }))
                        }
                        placeholder={expForm.splitMode === 'percentage' ? '%' : expForm.splitMode === 'shares' ? '1' : '0'}
                        className="w-16 rounded-lg border border-purple-500/30 bg-black/25 px-2 py-1 font-mono text-xs outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[var(--sx-muted)]">
                  <input
                    type="checkbox"
                    checked={expForm.recordInLedger}
                    onChange={(e) => setExpForm((f) => ({ ...f, recordInLedger: e.target.checked }))}
                    className="accent-[#D6AD60]"
                  />
                  <span>Also record my share as a personal expense (prevented from duplicating)</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExpenseForm(false)}
                    className="rounded-xl border border-purple-500/25 px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] px-5 py-2 text-xs font-bold text-white"
                  >
                    Save Shared Expense
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Balances & Settlements + Expenses List */}
          <div className="grid gap-6 xl:grid-cols-12">
            {/* Settlements & Member Balances */}
            <div className="space-y-4 xl:col-span-5">
              <div className="glass-panel rounded-3xl p-5">
                <div className="flex items-center gap-2">
                  <Handshake className="h-4 w-4 text-[#D6AD60]" />
                  <h3 className="font-display text-base font-bold">Pending Payments & Settlements</h3>
                </div>

                <div className="mt-3 space-y-2.5">
                  {balances.debts.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>All group balances are settled!</span>
                    </div>
                  ) : (
                    balances.debts.map((d, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-purple-500/20 bg-black/15 px-3.5 py-2.5 text-xs dark:bg-black/30"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold ${d.fromIsSelf ? 'text-rose-400' : ''}`}>
                            {d.fromName}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#D6AD60]" />
                          <span className={`font-bold ${d.toIsSelf ? 'text-emerald-400' : ''}`}>
                            {d.toName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#F4D58D]">
                            {formatMoney(d.amount, currency)}
                          </span>
                          <button
                            onClick={() =>
                              recordSplitSettlement(activeGroup.id, {
                                fromId: d.fromId,
                                toId: d.toId,
                                amount: d.amount,
                              })
                            }
                            className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500 hover:text-[#08070D]"
                          >
                            Mark Settled
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5">
                <h3 className="font-display text-base font-bold">Individual Balances</h3>
                <div className="mt-3 space-y-2">
                  {balances.memberBalances.map((mb) => (
                    <div
                      key={mb.id}
                      className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/10 px-3.5 py-2 text-xs dark:bg-black/25"
                    >
                      <div>
                        <p className="font-bold">{mb.name}</p>
                        <p className="text-[10px] text-[var(--sx-muted)]">
                          Paid {formatMoney(mb.paid, currency)} • Share {formatMoney(mb.share, currency)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                          mb.net > 0.01
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : mb.net < -0.01
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-white/10 text-[var(--sx-muted)]'
                        }`}
                      >
                        {mb.net > 0.01
                          ? `+${formatMoney(mb.net, currency)}`
                          : mb.net < -0.01
                          ? `-${formatMoney(Math.abs(mb.net), currency)}`
                          : 'Settled'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Shared Expense History + Settlement History */}
            <div className="space-y-4 xl:col-span-7">
              <div className="glass-panel rounded-3xl p-5">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#D6AD60]" />
                  <h3 className="font-display text-base font-bold">Shared Expenses</h3>
                </div>
                <div className="mt-3 space-y-2.5">
                  {(activeGroup.expenses || []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--sx-muted)]">
                      No shared expenses in this group yet.
                    </p>
                  ) : (
                    activeGroup.expenses.map((ex) => {
                      const payer = activeGroup.members.find((m) => m.id === ex.paidById);
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between rounded-2xl border border-purple-500/15 bg-black/15 px-4 py-3 text-xs dark:bg-black/30"
                        >
                          <div>
                            <p className="font-bold">{ex.title}</p>
                            <p className="text-[11px] text-[var(--sx-muted)]">
                              Paid by <strong>{payer?.name || 'Member'}</strong> • {ex.date} • Split ({ex.splitMode})
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-bold text-[#F4D58D]">
                              {formatMoney(ex.amount, currency)}
                            </span>
                            <button
                              onClick={() => deleteSplitExpense(activeGroup.id, ex.id)}
                              className="text-[var(--sx-muted)] hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {(activeGroup.settlements || []).length > 0 && (
                <div className="glass-panel rounded-3xl p-5">
                  <h3 className="font-display text-sm font-bold">Settlement History</h3>
                  <div className="mt-2.5 space-y-1.5">
                    {activeGroup.settlements.map((st) => {
                      const fromM = activeGroup.members.find((m) => m.id === st.fromId);
                      const toM = activeGroup.members.find((m) => m.id === st.toId);
                      return (
                        <div
                          key={st.id}
                          className="flex items-center justify-between rounded-xl bg-black/15 px-3 py-2 text-xs dark:bg-black/30"
                        >
                          <span>
                            {fromM?.name} paid {toM?.name} • {st.date}
                          </span>
                          <span className="font-mono font-bold text-emerald-400">
                            {formatMoney(st.amount, currency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
