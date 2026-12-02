import React, { useMemo, useRef, useState } from 'react';
import {
  User,
  Briefcase,
  Globe,
  Download,
  Upload,
  LogOut,
  RotateCcw,
  FileSpreadsheet,
  Sun,
  Moon,
  Plus,
  Trash2,
  ChevronDown,
  Wallet,
  BellRing,
  Tags,
  Target,
  ShieldCheck,
  BrainCircuit,
  Repeat,
  PiggyBank,
  ScanLine,
  Layers,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import {
  CURRENCY_CONFIG,
  computeDashboardMetrics,
  exportTransactionsCsv,
  formatMoney,
  toLocalDateKey,
} from '../../utils/finance';

const WORKSPACE_TYPES = ['Personal', 'Business', 'Freelance', 'Education', 'Travel', 'Custom Workspace'];

export default function ProfileSettingsView({ onReplayIntro }) {
  const {
    appState,
    activeWorkspace,
    authUser,
    theme,
    toggleTheme,
    currency,
    setCurrency,
    updateProfile,
    createWorkspace,
    switchWorkspace,
    deleteWorkspace,
    restoreBackup,
    enterDemoMode,
    logout,
    setActivePage,
    pushToast,
  } = useSpendX();

  const fileRef = useRef(null);
  const [profileForm, setProfileForm] = useState({
    name: appState?.profile?.name || '',
    role: appState?.profile?.role || '',
    monthlySavingsTarget: String(appState?.profile?.monthlySavingsTarget || 1500),
  });
  const [wsForm, setWsForm] = useState({ name: '', type: 'Business', monthlyBudget: '4000' });
  const [openSection, setOpenSection] = useState('all'); // mobile collapsible accordion support
  const [pendingCurrency, setPendingCurrency] = useState('');

  const monthMetrics = useMemo(
    () => computeDashboardMetrics(activeWorkspace, 'month'),
    [activeWorkspace]
  );

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendx-vault-backup-${toLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('JSON backup downloaded', 'gold');
  };

  const handleUploadBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await restoreBackup(parsed);
    } catch (err) {
      pushToast(err.message || 'Invalid backup file', 'danger');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadMonthlyReport = () => {
    const reportLines = [
      `SPENDX MONTHLY FINANCIAL REPORT — ${activeWorkspace?.name?.toUpperCase()}`,
      `Generated: ${new Date().toLocaleString()}`,
      `Currency: ${currency}`,
      `--------------------------------------------`,
      `Total Balance: ${formatMoney(monthMetrics.totalBalance, currency)}`,
      `Monthly Income: ${formatMoney(monthMetrics.totalIncome, currency)}`,
      `Monthly Expenses: ${formatMoney(monthMetrics.totalExpenses, currency)}`,
      `Net Savings: ${formatMoney(monthMetrics.savings, currency)}`,
      `Savings Rate: ${monthMetrics.savingsRate.toFixed(1)}%`,
      `Monthly Budget: ${formatMoney(monthMetrics.monthlyBudget, currency)}`,
      `Remaining Budget: ${formatMoney(monthMetrics.remainingBudget, currency)}`,
      `Financial Health: ${monthMetrics.healthScore}/100 (${monthMetrics.healthStatus})`,
    ];
    const blob = new Blob([reportLines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendx-monthly-report-${toLocalDateKey(new Date())}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Monthly financial report exported', 'gold');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Vault Preferences & Workspaces
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Profile & Control</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              appState?.isDemo
                ? 'border border-[#D6AD60]/40 bg-[#D6AD60]/15 text-[#F4D58D]'
                : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {appState?.isDemo ? 'Demo Sandbox (Isolated)' : `Verified: ${authUser?.email || appState?.profile?.email}`}
          </span>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-4 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{appState?.isDemo ? 'Exit Demo / Sign In' : 'Logout'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Hub Quick Links */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:hidden">
        {[
          { id: 'ai', label: 'SpendX AI', icon: BrainCircuit },
          { id: 'subscriptions', label: 'Subscriptions', icon: Repeat },
          { id: 'goals', label: 'Savings Goals', icon: PiggyBank },
          { id: 'receipts', label: 'Receipt Scan', icon: ScanLine },
          { id: 'envelopes', label: 'Envelopes', icon: Layers },
          { id: 'anomalies', label: 'Smart Alerts', icon: AlertTriangle },
          { id: 'reports', label: 'Full Report', icon: FileSpreadsheet },
          { id: 'splits', label: 'Split Bills', icon: Users },
          { id: 'wallets', label: 'Wallets', icon: Wallet },
          { id: 'reminders', label: 'Reminders', icon: BellRing },
          { id: 'categories', label: 'Categories', icon: Tags },
          { id: 'budgets', label: 'Budgets', icon: Target },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className="glass-panel flex items-center gap-2.5 rounded-2xl p-3.5 text-left text-xs font-bold transition hover:border-[#D6AD60]/50"
            >
              <Icon className="h-4 w-4 text-[#D6AD60]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile & Currency & Theme */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-6">
          <button
            type="button"
            onClick={() => setOpenSection((s) => (s === 'profile' ? 'all' : 'profile'))}
            className="flex w-full items-center justify-between lg:cursor-default"
          >
            <h3 className="font-display text-lg font-bold">Profile & Currency</h3>
            <ChevronDown className="h-4 w-4 lg:hidden" />
          </button>

          <div className={`mt-4 space-y-4 ${openSection === 'workspaces' ? 'hidden lg:block' : ''}`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Display Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Membership Title</label>
                <input
                  type="text"
                  value={profileForm.role}
                  onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Currency</label>
                <div className="flex items-center gap-2 rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 dark:bg-[#120B22]">
                  <Globe className="h-3.5 w-3.5 text-[#D6AD60]" />
                  <select
                    value={pendingCurrency || currency}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (next !== currency) setPendingCurrency(next);
                      else setPendingCurrency('');
                    }}
                    className="w-full bg-transparent text-xs font-semibold outline-none dark:bg-[#120B22]"
                  >
                    {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                      <option key={code} value={code}>
                        {code} ({cfg.symbol.trim()}) — {cfg.name}
                      </option>
                    ))}
                  </select>
                </div>
                {pendingCurrency && pendingCurrency !== currency && (
                  <div className="mt-2 rounded-xl border border-[#D6AD60]/35 bg-[#D6AD60]/10 p-2.5 text-[11px]">
                    <p className="font-semibold text-[#F4D58D]">
                      Switch {currency} → {pendingCurrency}:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrency(pendingCurrency, true);
                          setPendingCurrency('');
                        }}
                        className="rounded-lg bg-[#D6AD60] px-2.5 py-1 text-[10px] font-bold text-[#08070D]"
                      >
                        Convert Amounts
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrency(pendingCurrency, false);
                          setPendingCurrency('');
                        }}
                        className="rounded-lg border border-[#D6AD60]/40 px-2.5 py-1 text-[10px] font-semibold text-[#F4D58D]"
                      >
                        Keep Same Numbers
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingCurrency('')}
                        className="px-2 py-1 text-[10px] text-[var(--sx-muted)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Theme Mode</label>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex w-full items-center justify-between rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 text-xs font-semibold dark:bg-black/35"
                >
                  <span>{theme === 'dark' ? 'Night Mode (Obsidian & Gold)' : 'Day Mode (Warm Lavender)'}</span>
                  {theme === 'dark' ? (
                    <Moon className="h-4 w-4 text-[#A855F7]" />
                  ) : (
                    <Sun className="h-4 w-4 text-[#D6AD60]" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  updateProfile({
                    name: profileForm.name,
                    role: profileForm.role,
                    monthlySavingsTarget: Number(profileForm.monthlySavingsTarget || 1500),
                  })
                }
                className="rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] px-4 py-2 text-xs font-bold text-white"
              >
                Save Profile
              </button>
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="rounded-xl border border-purple-500/25 px-4 py-2 text-xs font-semibold"
                >
                  Replay 3D Intro
                </button>
              )}
              {appState?.isDemo && (
                <button
                  type="button"
                  onClick={() => enterDemoMode(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#D6AD60]/35 px-4 py-2 text-xs font-semibold text-[#D6AD60]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Demo Data</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Workspaces Manager */}
        <div className="glass-panel rounded-3xl p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#D6AD60]" />
            <h3 className="font-display text-lg font-bold">Financial Workspaces</h3>
          </div>
          <p className="text-xs text-[var(--sx-muted)]">
            Each workspace keeps separate transactions, budgets, wallets, categories, and reminders.
          </p>

          <div className="mt-4 space-y-2">
            {(appState?.workspaces || []).map((ws) => {
              const isActive = ws.id === activeWorkspace?.id;
              return (
                <div
                  key={ws.id}
                  onClick={() => switchWorkspace(ws.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs transition ${
                    isActive
                      ? 'border-[#D6AD60] bg-gradient-to-r from-[#7029D9]/25 to-[#D6AD60]/15'
                      : 'border-purple-500/15 bg-black/10 hover:border-purple-500/40 dark:bg-black/25'
                  }`}
                >
                  <div>
                    <p className="font-bold">
                      {ws.name}{' '}
                      <span className="ml-1 text-[10px] font-normal text-[var(--sx-muted)]">({ws.type})</span>
                    </p>
                    <p className="text-[10px] text-[var(--sx-muted)]">
                      {ws.transactions.length} tx • {ws.wallets.length} wallets • Budget{' '}
                      {formatMoney(ws.monthlyBudget, currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive && (
                      <span className="rounded-full bg-[#D6AD60] px-2 py-0.5 text-[10px] font-bold text-[#08070D]">
                        Active
                      </span>
                    )}
                    {appState.workspaces.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteWorkspace(ws.id);
                        }}
                        className="rounded-lg p-1 text-[var(--sx-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!wsForm.name.trim()) return;
              createWorkspace(wsForm);
              setWsForm({ name: '', type: 'Business', monthlyBudget: '4000' });
            }}
            className="mt-4 grid gap-2 sm:grid-cols-4"
          >
            <input
              type="text"
              required
              placeholder="New workspace"
              value={wsForm.name}
              onChange={(e) => setWsForm((w) => ({ ...w, name: e.target.value }))}
              className="rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
            />
            <select
              value={wsForm.type}
              onChange={(e) => setWsForm((w) => ({ ...w, type: e.target.value }))}
              className="rounded-xl border border-purple-500/20 bg-black/15 px-2.5 py-2 text-xs outline-none dark:bg-[#120B22]"
            >
              {WORKSPACE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Budget"
              value={wsForm.monthlyBudget}
              onChange={(e) => setWsForm((w) => ({ ...w, monthlyBudget: e.target.value }))}
              className="rounded-xl border border-purple-500/20 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] py-2 text-xs font-bold text-[#08070D]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </div>

      {/* Monthly Financial Report + Exports + Backup & Restore */}
      <div className="glass-panel-gold rounded-3xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#D6AD60]">
              Monthly Financial Report & Data Portability
            </span>
            <h3 className="mt-1 font-display text-lg font-bold">
              {activeWorkspace?.name} — Health Score {monthMetrics.healthScore}/100 ({monthMetrics.healthStatus})
            </h3>
            <p className="mt-1 text-xs text-[var(--sx-muted)]">
              Income {formatMoney(monthMetrics.totalIncome, currency)} • Spend{' '}
              {formatMoney(monthMetrics.totalExpenses, currency)} • Savings Rate{' '}
              {monthMetrics.savingsRate.toFixed(1)}%
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleDownloadMonthlyReport}
              className="glass-panel flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#D6AD60]" />
              <span>Monthly Report</span>
            </button>

            <button
              onClick={() =>
                exportTransactionsCsv(
                  activeWorkspace?.transactions || [],
                  activeWorkspace?.categories || [],
                  activeWorkspace?.wallets || [],
                  currency
                )
              }
              className="glass-panel flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]"
            >
              <Download className="h-4 w-4 text-[#A855F7]" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handleDownloadBackup}
              className="glass-panel flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              <span>Backup JSON</span>
            </button>

            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7029D9] to-[#A855F7] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Upload className="h-4 w-4" />
              <span>Restore Backup</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleUploadBackup}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
