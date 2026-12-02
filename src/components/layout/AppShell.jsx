import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  CalendarDays,
  BellRing,
  Wallet,
  Tags,
  Target,
  User,
  Search,
  Bell,
  Sun,
  Moon,
  Plus,
  ChevronDown,
  X,
  Check,
  Sparkles,
  BrainCircuit,
  Repeat,
  PiggyBank,
  ScanLine,
  Layers,
  AlertTriangle,
  FileSpreadsheet,
  Users,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney } from '../../utils/finance';
import { getWorkspaceIcon } from '../../utils/icons';
import DashboardView from '../dashboard/DashboardView';
import AnalyticsView from '../analytics/AnalyticsView';
import TransactionsView from '../transactions/TransactionsView';
import CalendarView from '../calendar/CalendarView';
import RemindersView from '../reminders/RemindersView';
import WalletsView from '../wallets/WalletsView';
import CategoriesView from '../categories/CategoriesView';
import BudgetsView from '../budgets/BudgetsView';
import ProfileSettingsView from '../profile/ProfileSettingsView';
import TransactionModal from '../transactions/TransactionModal';
import SpendXIntelligenceView from '../ai/SpendXIntelligenceView';
import FloatingAiChat from '../ai/FloatingAiChat';
import SubscriptionsView from '../subscriptions/SubscriptionsView';
import SavingsGoalsView from '../goals/SavingsGoalsView';
import ReceiptScannerView from '../receipts/ReceiptScannerView';
import EnvelopesView from '../envelopes/EnvelopesView';
import AnomaliesView from '../anomalies/AnomaliesView';
import MonthlyReportView from '../reports/MonthlyReportView';
import SplitBillsView from '../splits/SplitBillsView';

const DESKTOP_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'ai', label: 'SpendX AI', icon: BrainCircuit },
  { id: 'subscriptions', label: 'Subscriptions', icon: Repeat },
  { id: 'goals', label: 'Savings Goals', icon: PiggyBank },
  { id: 'receipts', label: 'Receipt Scanner', icon: ScanLine },
  { id: 'envelopes', label: 'Money Envelopes', icon: Layers },
  { id: 'anomalies', label: 'Smart Alerts', icon: AlertTriangle },
  { id: 'reports', label: 'Monthly Report', icon: FileSpreadsheet },
  { id: 'splits', label: 'Split Bills', icon: Users },
  { id: 'reminders', label: 'Reminders', icon: BellRing },
  { id: 'wallets', label: 'Wallets', icon: Wallet },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'profile', label: 'Profile & Settings', icon: User },
];

// Required iPhone-style 5 bottom navigation items
const MOBILE_BOTTOM_NAV = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function AppShell({ onReplayIntro }) {
  const {
    appState,
    activeWorkspace,
    activePage,
    setActivePage,
    theme,
    toggleTheme,
    currency,
    switchWorkspace,
    globalSearch,
    setGlobalSearch,
    notifications,
    dismissNotification,
    toasts,
    syncStatus,
  } = useSpendX();

  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || !activeWorkspace) return [];
    const results = [];
    activeWorkspace.transactions.forEach((t) => {
      if (t.name.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q)) {
        results.push({
          id: `sr-tx-${t.id}`,
          title: t.name,
          subtitle: `${t.date} • ${formatMoney(t.amount, currency)}`,
          badge: t.type,
          page: 'transactions',
        });
      }
    });
    activeWorkspace.wallets.forEach((w) => {
      if (w.name.toLowerCase().includes(q) || w.type.toLowerCase().includes(q)) {
        results.push({
          id: `sr-w-${w.id}`,
          title: w.name,
          subtitle: `${w.type} • ${formatMoney(w.balance, currency)}`,
          badge: 'Wallet',
          page: 'wallets',
        });
      }
    });
    activeWorkspace.reminders.forEach((r) => {
      if (r.title.toLowerCase().includes(q)) {
        results.push({
          id: `sr-r-${r.id}`,
          title: r.title,
          subtitle: `Due ${r.dueDate} • ${formatMoney(r.amount, currency)}`,
          badge: 'Reminder',
          page: 'reminders',
        });
      }
    });
    return results.slice(0, 7);
  }, [globalSearch, activeWorkspace, currency]);

  const ActiveWsIcon = getWorkspaceIcon(activeWorkspace?.icon);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardView onOpenQuickAdd={() => setQuickAddOpen(true)} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'transactions':
        return <TransactionsView />;
      case 'calendar':
        return <CalendarView />;
      case 'reminders':
        return <RemindersView />;
      case 'wallets':
        return <WalletsView />;
      case 'categories':
        return <CategoriesView />;
      case 'budgets':
        return <BudgetsView />;
      case 'ai':
        return <SpendXIntelligenceView />;
      case 'subscriptions':
        return <SubscriptionsView />;
      case 'goals':
        return <SavingsGoalsView />;
      case 'receipts':
        return <ReceiptScannerView />;
      case 'envelopes':
        return <EnvelopesView />;
      case 'anomalies':
        return <AnomaliesView />;
      case 'reports':
        return <MonthlyReportView />;
      case 'splits':
        return <SplitBillsView />;
      case 'profile':
        return <ProfileSettingsView onReplayIntro={onReplayIntro} />;
      default:
        return <DashboardView onOpenQuickAdd={() => setQuickAddOpen(true)} />;
    }
  };

  return (
    <div className="spendx-ambient-bg min-h-screen text-[var(--sx-text)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-purple-500/15 bg-[var(--sx-surface-strong)] p-4 backdrop-blur-2xl lg:flex print:hidden">
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#D6AD60]/50 bg-gradient-to-br from-[#7029D9] via-[#160D29] to-[#D6AD60]/30 shadow-neon-purple">
              <span className="gold-gradient-text font-display text-base font-bold">SX</span>
            </div>
            <div>
              <span className="font-display text-xl font-bold">
                Spend<span className="gold-gradient-text">X</span>
              </span>
              <p className="text-[10px] tracking-[0.16em] uppercase text-[var(--sx-muted)]">
                Track Smarter
              </p>
            </div>
          </div>

          {/* Workspace Switcher */}
          <div className="relative mt-4">
            <button
              onClick={() => setWsDropdownOpen((o) => !o)}
              className="glass-panel-gold flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs transition hover:border-[#F4D58D]/60"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#7029D9]/25 text-[#F4D58D]">
                  <ActiveWsIcon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">Workspace</p>
                  <p className="font-bold">{activeWorkspace?.name}</p>
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-[var(--sx-muted)]" />
            </button>

            {wsDropdownOpen && (
              <div className="glass-panel-gold absolute left-0 right-0 top-full z-40 mt-2 rounded-2xl p-1.5 shadow-2xl">
                {(appState?.workspaces || []).map((ws) => {
                  const Icon = getWorkspaceIcon(ws.icon);
                  const active = ws.id === activeWorkspace?.id;
                  return (
                    <button
                      key={ws.id}
                      onClick={() => {
                        switchWorkspace(ws.id);
                        setWsDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        active ? 'bg-[#7029D9]/30 text-[#F4D58D]' : 'hover:bg-purple-500/10'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5" />
                        {ws.name}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-[#D6AD60]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nav Links */}
          <nav className="no-scrollbar mt-4 flex-1 space-y-1 overflow-y-auto pr-1">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActivePage(item.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7]/80 text-white shadow-neon-purple'
                      : 'text-[var(--sx-muted)] hover:bg-purple-500/10 hover:text-[var(--sx-text)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-[#F4D58D]' : ''}`} />
                    {item.label}
                  </span>
                  {(item.id === 'reminders' || item.id === 'anomalies' || item.id === 'envelopes') &&
                    notifications.some((n) => n.targetPage === item.id) && (
                      <span className="h-2 w-2 rounded-full bg-rose-400" />
                    )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom CTA & Mode Status */}
        <div className="mt-3 space-y-2.5 pt-2">
          <button
            onClick={() => setQuickAddOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>Quick Transaction</span>
          </button>

          <div className="rounded-2xl border border-purple-500/15 bg-black/15 px-3 py-2 text-[11px] dark:bg-black/30">
            <div className="flex items-center justify-between">
              <span className="font-semibold truncate">{appState?.profile?.name}</span>
              <span className="text-[10px] text-[#D6AD60]">
                {appState?.isDemo ? 'DEMO' : syncStatus === 'saving' ? 'SYNC...' : 'SAVED'}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top Bar (iPhone safe-top aware + Desktop Search/Notifications/Theme) */}
        <header className="safe-top sticky top-0 z-20 border-b border-purple-500/15 bg-[var(--sx-bg)]/80 px-4 py-3 backdrop-blur-xl sm:px-6 print:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            {/* Mobile Brand + Workspace Pill */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D6AD60]/50 bg-[#160D29]">
                <span className="gold-gradient-text font-display text-xs font-bold">SX</span>
              </div>
              <select
                value={activeWorkspace?.id || ''}
                onChange={(e) => switchWorkspace(e.target.value)}
                className="rounded-xl border border-purple-500/25 bg-black/15 px-2.5 py-1.5 text-xs font-bold outline-none dark:bg-[#120B22]"
              >
                {(appState?.workspaces || []).map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sx-muted)]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search transactions, wallets, bills..."
                className="w-full rounded-2xl border border-purple-500/20 bg-black/10 py-2 pl-10 pr-8 text-xs outline-none transition focus:border-[#D6AD60] dark:bg-black/30"
              />
              {globalSearch && (
                <button
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--sx-muted)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {searchResults.length > 0 && (
                <div className="glass-panel-gold absolute left-0 right-0 top-full z-40 mt-2 rounded-2xl p-2 shadow-2xl">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      onClick={() => {
                        setActivePage(res.page);
                        setGlobalSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-purple-500/15"
                    >
                      <div>
                        <p className="font-semibold">{res.title}</p>
                        <p className="text-[10px] text-[var(--sx-muted)]">{res.subtitle}</p>
                      </div>
                      <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#F4D58D]">
                        {res.badge}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Controls: Currency, Notifications, Theme */}
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-[#D6AD60]/30 bg-[#D6AD60]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#D6AD60] sm:inline-flex">
                {currency}
              </span>

              {/* Notification Center Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="glass-panel relative rounded-full p-2.5 transition hover:border-[#D6AD60]/50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="glass-panel-gold absolute right-0 top-full z-40 mt-2 w-80 rounded-3xl p-4 shadow-2xl">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-display text-sm font-bold">
                        Notification Center ({notifications.length})
                      </span>
                      <button onClick={() => setNotifOpen(false)} className="text-[var(--sx-muted)]">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[var(--sx-muted)]">
                          You’re all caught up! No active alerts.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-2xl border border-purple-500/20 bg-black/20 p-3 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                onClick={() => {
                                  setActivePage(n.targetPage);
                                  setNotifOpen(false);
                                }}
                                className="text-left"
                              >
                                <p
                                  className={`font-bold ${
                                    n.severity === 'danger'
                                      ? 'text-rose-400'
                                      : n.severity === 'warning'
                                      ? 'text-amber-300'
                                      : 'text-[#F4D58D]'
                                  }`}
                                >
                                  {n.title}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[var(--sx-muted)]">{n.detail}</p>
                              </button>
                              <button
                                onClick={() => dismissNotification(n.id)}
                                className="text-[var(--sx-muted)] hover:text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={toggleTheme}
                className="glass-panel rounded-full p-2.5 transition hover:border-[#A855F7]/50"
                aria-label="Toggle Theme"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[#F4D58D]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#7029D9]" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Quick Sub-Module Pills */}
          <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto lg:hidden">
            {[
              { id: 'ai', label: 'SpendX AI' },
              { id: 'subscriptions', label: 'Subscriptions' },
              { id: 'goals', label: 'Goals' },
              { id: 'receipts', label: 'Scan Receipt' },
              { id: 'envelopes', label: 'Envelopes' },
              { id: 'anomalies', label: 'Alerts' },
              { id: 'reports', label: 'Report' },
              { id: 'splits', label: 'Split Bills' },
              { id: 'wallets', label: 'Wallets' },
              { id: 'reminders', label: 'Reminders' },
              { id: 'categories', label: 'Categories' },
              { id: 'budgets', label: 'Budgets' },
            ].map((pill) => (
              <button
                key={pill.id}
                onClick={() => setActivePage(pill.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activePage === pill.id
                    ? 'bg-gradient-to-r from-[#7029D9] to-[#D6AD60] text-white'
                    : 'glass-panel text-[var(--sx-muted)]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main Page Canvas */}
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activePage}-${activeWorkspace?.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* iPhone-Style Bottom Navigation Bar (Mobile) */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-purple-500/20 bg-[var(--sx-surface-strong)]/95 px-2 pt-2 backdrop-blur-2xl lg:hidden print:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className="flex min-w-[58px] flex-col items-center gap-1 py-1"
              >
                <div
                  className={`flex h-8 w-12 items-center justify-center rounded-2xl transition ${
                    active
                      ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white shadow-neon-purple'
                      : 'text-[var(--sx-muted)]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#F4D58D]' : ''}`} />
                </div>
                <span
                  className={`text-[10px] font-semibold ${
                    active ? 'text-[#F4D58D]' : 'text-[var(--sx-muted)]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live Toast Notifications */}
      <div className="pointer-events-none fixed bottom-24 right-4 z-50 flex flex-col gap-2 lg:bottom-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className="glass-panel-gold pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-semibold shadow-2xl"
            >
              <Sparkles
                className={`h-4 w-4 ${
                  t.tone === 'danger'
                    ? 'text-rose-400'
                    : t.tone === 'warning'
                    ? 'text-amber-300'
                    : 'text-[#F4D58D]'
                }`}
              />
              <span>{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <FloatingAiChat />
      <TransactionModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
