import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  computeEnvelopeMetrics,
  convertStateCurrency,
  detectSpendingAnomalies,
  toLocalDateKey,
} from '../utils/finance';

const SpendXContext = createContext(null);

const TOKEN_KEY = 'spendx_auth_token';
const MODE_KEY = 'spendx_session_mode'; // 'auth' | 'demo' | ''
const DEMO_CACHE_KEY = 'spendx_demo_state_v1';
const USER_CACHE_KEY = 'spendx_user_state_cache_v1';

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `sx-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const DEFAULT_CATEGORIES = [
  { id: 'cat-food', name: 'Food & Dining', color: '#D6AD60', icon: 'Utensils', budget: 650 },
  { id: 'cat-shopping', name: 'Shopping', color: '#A855F7', icon: 'ShoppingBag', budget: 550 },
  { id: 'cat-transport', name: 'Transportation', color: '#38BDF8', icon: 'Car', budget: 300 },
  { id: 'cat-entertainment', name: 'Entertainment', color: '#F472B6', icon: 'Film', budget: 240 },
  { id: 'cat-health', name: 'Health', color: '#34D399', icon: 'HeartPulse', budget: 280 },
  { id: 'cat-education', name: 'Education', color: '#60A5FA', icon: 'GraduationCap', budget: 350 },
  { id: 'cat-bills', name: 'Bills & Utilities', color: '#FBBF24', icon: 'Zap', budget: 480 },
  { id: 'cat-travel', name: 'Travel', color: '#818CF8', icon: 'Plane', budget: 700 },
  { id: 'cat-subs', name: 'Subscriptions', color: '#C084FC', icon: 'Repeat', budget: 180 },
  { id: 'cat-personal', name: 'Personal Care', color: '#FB7185', icon: 'Sparkles', budget: 200 },
  { id: 'cat-invest', name: 'Investments', color: '#F4D58D', icon: 'TrendingUp', budget: 900 },
  { id: 'cat-other', name: 'Other', color: '#A5A0B2', icon: 'Layers', budget: 220 },
];

export function SpendXProvider({ children }) {
  const [appState, setAppState] = useState(null);
  const [authMode, setAuthMode] = useState(() => localStorage.getItem(MODE_KEY) || '');
  const [authUser, setAuthUser] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [dismissedNotifs, setDismissedNotifs] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | saving | saved | offline

  // Global UI navigation & filters
  const [activePage, setActivePage] = useState('dashboard');
  const [dateRange, setDateRange] = useState('month'); // today | week | month | year | custom
  const [customRange, setCustomRange] = useState({ start: '', end: '' });
  const [globalSearch, setGlobalSearch] = useState('');

  const saveTimerRef = useRef(null);

  const pushToast = useCallback((message, tone = 'info') => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Apply Dark/Light theme class to <html>
  const theme = appState?.theme || 'dark';
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#08070D');
    } else {
      root.classList.remove('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#FAF8FF');
    }
  }, [theme]);

  // Initial session hydration (real JWT user vs demo session)
  useEffect(() => {
    let active = true;
    async function init() {
      const token = localStorage.getItem(TOKEN_KEY);
      const savedMode = localStorage.getItem(MODE_KEY);

      if (token && savedMode === 'auth') {
        try {
          const [meRes, stateRes] = await Promise.all([
            fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('/api/state', { headers: { Authorization: `Bearer ${token}` } }),
          ]);
          if (meRes.ok && stateRes.ok) {
            const meData = await meRes.json();
            const stateData = await stateRes.json();
            if (active) {
              setAuthUser(meData.user);
              setAppState(stateData.state);
              setAuthMode('auth');
              localStorage.setItem(USER_CACHE_KEY, JSON.stringify(stateData.state));
              setLoadingSession(false);
              return;
            }
          } else {
            localStorage.removeItem(TOKEN_KEY);
          }
        } catch {
          const cached = localStorage.getItem(USER_CACHE_KEY);
          if (cached && active) {
            setAppState(JSON.parse(cached));
            setAuthMode('auth');
            setSyncStatus('offline');
            setLoadingSession(false);
            return;
          }
        }
      }

      if (savedMode === 'demo') {
        const cachedDemo = localStorage.getItem(DEMO_CACHE_KEY);
        if (cachedDemo && active) {
          setAppState(JSON.parse(cachedDemo));
          setAuthMode('demo');
          setLoadingSession(false);
          return;
        }
        try {
          const res = await fetch('/api/demo');
          if (res.ok && active) {
            const demo = await res.json();
            setAppState(demo);
            localStorage.setItem(DEMO_CACHE_KEY, JSON.stringify(demo));
            setAuthMode('demo');
            setLoadingSession(false);
            return;
          }
        } catch {
          // handled below
        }
      }

      if (active) {
        setLoadingSession(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Persist changes cleanly (separated: Demo -> DEMO_CACHE_KEY, Auth -> Backend /api/state + USER_CACHE_KEY)
  const persistState = useCallback((nextState) => {
    if (!nextState) return;
    if (nextState.isDemo) {
      localStorage.setItem(DEMO_CACHE_KEY, JSON.stringify(nextState));
      return;
    }
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(nextState));
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    setSyncStatus('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/state', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ state: nextState }),
        });
        setSyncStatus(res.ok ? 'saved' : 'offline');
      } catch {
        setSyncStatus('offline');
      }
    }, 450);
  }, []);

  const updateState = useCallback(
    (updater) => {
      setAppState((prev) => {
        if (!prev) return prev;
        const next = typeof updater === 'function' ? updater(prev) : updater;
        persistState(next);
        return next;
      });
    },
    [persistState]
  );

  // Auth Actions
  const enterDemoMode = useCallback(async (forceReset = false) => {
    if (!forceReset) {
      const existing = localStorage.getItem(DEMO_CACHE_KEY);
      if (existing) {
        setAppState(JSON.parse(existing));
        setAuthMode('demo');
        setAuthUser(null);
        localStorage.setItem(MODE_KEY, 'demo');
        return;
      }
    }
    const res = await fetch('/api/demo');
    const demo = await res.json();
    localStorage.setItem(DEMO_CACHE_KEY, JSON.stringify(demo));
    localStorage.setItem(MODE_KEY, 'demo');
    setAuthUser(null);
    setAuthMode('demo');
    setAppState(demo);
    if (forceReset) pushToast('Demo workspace reset to fresh sample data', 'gold');
  }, [pushToast]);

  const login = useCallback(async ({ email, password }) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(MODE_KEY, 'auth');
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data.state));
    setAuthUser(data.user);
    setAuthMode('auth');
    setAppState(data.state);
    pushToast(`Welcome back, ${data.user.name}`, 'gold');
  }, [pushToast]);

  const register = useCallback(async ({ name, email, password, currency, seedWithSample }) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, currency, seedWithSample }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(MODE_KEY, 'auth');
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data.state));
    setAuthUser(data.user);
    setAuthMode('auth');
    setAppState(data.state);
    pushToast(`SpendX vault created for ${data.user.name}`, 'gold');
  }, [pushToast]);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    localStorage.removeItem(MODE_KEY);
    setAuthUser(null);
    setAuthMode('');
    setAppState(null);
    setActivePage('dashboard');
  }, []);

  // Active workspace helper
  const activeWorkspace = useMemo(() => {
    if (!appState?.workspaces?.length) return null;
    return (
      appState.workspaces.find((w) => w.id === appState.activeWorkspaceId) || appState.workspaces[0]
    );
  }, [appState]);

  const updateActiveWorkspace = useCallback(
    (wsUpdater) => {
      updateState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((ws) =>
          ws.id === (prev.activeWorkspaceId || prev.workspaces[0]?.id)
            ? wsUpdater(ws)
            : ws
        ),
      }));
    },
    [updateState]
  );

  // Transactions CRUD (updates wallet balance automatically!)
  const applyWalletDelta = (wallets, walletId, type, amount, reverse = false) => {
    const sign = reverse ? -1 : 1;
    return wallets.map((w) => {
      if (w.id !== walletId) return w;
      const amt = Number(amount || 0);
      let delta = 0;
      if (w.type === 'Credit Card') {
        delta = (type === 'expense' ? amt : -amt) * sign;
      } else {
        delta = (type === 'income' ? amt : -amt) * sign;
      }
      return { ...w, balance: Number((Number(w.balance || 0) + delta).toFixed(2)) };
    });
  };

  const addTransaction = useCallback(
    (txInput) => {
      const baseCurrency = appState?.currency || 'USD';
      const tx = {
        id: uid(),
        name: txInput.name,
        amount: Number(txInput.amount),
        originalAmount: txInput.originalAmount != null ? Number(txInput.originalAmount) : Number(txInput.amount),
        originalCurrency: txInput.originalCurrency || baseCurrency,
        exchangeRate: txInput.exchangeRate != null ? Number(txInput.exchangeRate) : 1,
        type: txInput.type,
        categoryId: txInput.categoryId,
        envelopeId: txInput.envelopeId || null,
        walletId: txInput.walletId,
        paymentMethod: txInput.paymentMethod || 'Card',
        date: txInput.date || toLocalDateKey(new Date()),
        time: txInput.time || '12:00',
        notes: txInput.notes || '',
      };

      updateActiveWorkspace((ws) => {
        const nextTransactions = [tx, ...ws.transactions];
        const nextWallets = applyWalletDelta(ws.wallets, tx.walletId, tx.type, tx.amount, false);

        // Check category budget alert
        if (tx.type === 'expense') {
          const cat = ws.categories.find((c) => c.id === tx.categoryId);
          if (cat && cat.budget > 0) {
            const now = new Date();
            const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const catSpend = nextTransactions
              .filter((t) => t.type === 'expense' && t.categoryId === cat.id && t.date.startsWith(ym))
              .reduce((s, t) => s + Number(t.amount || 0), 0);
            const pct = (catSpend / cat.budget) * 100;
            if (pct >= 100) {
              pushToast(`Budget exceeded for ${cat.name} (${pct.toFixed(0)}%)`, 'danger');
            } else if (pct >= 80) {
              pushToast(`Approaching ${cat.name} limit (${pct.toFixed(0)}% used)`, 'warning');
            }
          }

          // Check digital envelope threshold (80%, 90%, 100%)
          const ym = toLocalDateKey(new Date()).slice(0, 7);
          (ws.envelopes || [])
            .filter((e) => (tx.envelopeId ? e.id === tx.envelopeId : e.categoryId === tx.categoryId))
            .forEach((env) => {
              if (!env.allocated) return;
              const envSpend = nextTransactions
                .filter(
                  (t) =>
                    t.type === 'expense' &&
                    t.date.startsWith(ym) &&
                    (t.envelopeId ? t.envelopeId === env.id : t.categoryId === env.categoryId)
                )
                .reduce((s, t) => s + Number(t.amount || 0), 0);
              const envPct = (envSpend / env.allocated) * 100;
              if (envPct >= 100) pushToast(`Envelope "${env.name}" overspent (${envPct.toFixed(0)}%)`, 'danger');
              else if (envPct >= 90) pushToast(`Envelope "${env.name}" at ${envPct.toFixed(0)}% (90%+ threshold)`, 'warning');
              else if (envPct >= 80) pushToast(`Envelope "${env.name}" reached ${envPct.toFixed(0)}% (80%+ watch)`, 'gold');
            });
        }
        return { ...ws, transactions: nextTransactions, wallets: nextWallets };
      });
      pushToast(`${tx.type === 'income' ? 'Income' : 'Expense'} "${tx.name}" recorded`, 'success');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateTransaction = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => {
        const old = ws.transactions.find((t) => t.id === id);
        if (!old) return ws;
        let wallets = applyWalletDelta(ws.wallets, old.walletId, old.type, old.amount, true);
        const updated = { ...old, ...patch, amount: Number(patch.amount ?? old.amount) };
        wallets = applyWalletDelta(wallets, updated.walletId, updated.type, updated.amount, false);
        return {
          ...ws,
          wallets,
          transactions: ws.transactions.map((t) => (t.id === id ? updated : t)),
        };
      });
      pushToast('Transaction updated', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteTransaction = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => {
        const target = ws.transactions.find((t) => t.id === id);
        if (!target) return ws;
        const wallets = applyWalletDelta(ws.wallets, target.walletId, target.type, target.amount, true);
        return {
          ...ws,
          wallets,
          transactions: ws.transactions.filter((t) => t.id !== id),
        };
      });
      pushToast('Transaction deleted', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  // Scheduled Transactions
  const addScheduledTransaction = useCallback(
    (item) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        scheduledTransactions: [{ id: uid(), ...item, amount: Number(item.amount) }, ...(ws.scheduledTransactions || [])],
      }));
      pushToast('Scheduled transaction added', 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteScheduledTransaction = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        scheduledTransactions: (ws.scheduledTransactions || []).filter((s) => s.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  const postScheduledTransaction = useCallback(
    (scheduled) => {
      addTransaction({
        name: scheduled.name,
        amount: scheduled.amount,
        type: scheduled.type,
        categoryId: scheduled.categoryId,
        walletId: scheduled.walletId,
        paymentMethod: 'Scheduled Auto-Post',
        date: scheduled.date,
        time: scheduled.time || '09:00',
        notes: scheduled.notes || '',
      });
      deleteScheduledTransaction(scheduled.id);
    },
    [addTransaction, deleteScheduledTransaction]
  );

  // Wallets
  const addWallet = useCallback(
    (wallet) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        wallets: [...ws.wallets, { id: uid(), ...wallet, balance: Number(wallet.balance || 0) }],
      }));
      pushToast(`Wallet "${wallet.name}" created`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateWallet = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        wallets: ws.wallets.map((w) => (w.id === id ? { ...w, ...patch, balance: Number(patch.balance ?? w.balance) } : w)),
      }));
    },
    [updateActiveWorkspace]
  );

  const deleteWallet = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        wallets: ws.wallets.filter((w) => w.id !== id),
      }));
      pushToast('Wallet removed', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const transferBetweenWallets = useCallback(
    ({ fromId, toId, amount, notes }) => {
      const amt = Number(amount);
      if (!fromId || !toId || fromId === toId || amt <= 0) return;
      updateActiveWorkspace((ws) => {
        const fromW = ws.wallets.find((w) => w.id === fromId);
        const toW = ws.wallets.find((w) => w.id === toId);
        if (!fromW || !toW) return ws;
        const wallets = ws.wallets.map((w) => {
          if (w.id === fromId) {
            const delta = w.type === 'Credit Card' ? amt : -amt;
            return { ...w, balance: Number((w.balance + delta).toFixed(2)) };
          }
          if (w.id === toId) {
            const delta = w.type === 'Credit Card' ? -amt : amt;
            return { ...w, balance: Number((w.balance + delta).toFixed(2)) };
          }
          return w;
        });
        return { ...ws, wallets };
      });
      pushToast(`Transferred ${notes ? `(${notes})` : 'between wallets'}`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  // Categories
  const addCategory = useCallback(
    (cat) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        categories: [...ws.categories, { id: uid(), ...cat, budget: Number(cat.budget || 0) }],
      }));
      pushToast(`Category "${cat.name}" added`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateCategory = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        categories: ws.categories.map((c) => (c.id === id ? { ...c, ...patch, budget: Number(patch.budget ?? c.budget) } : c)),
      }));
      pushToast('Category updated', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteCategory = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        categories: ws.categories.filter((c) => c.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  // Reminders
  const addReminder = useCallback(
    (rem) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reminders: [{ id: uid(), completed: false, ...rem, amount: Number(rem.amount || 0) }, ...ws.reminders],
      }));
      pushToast(`Reminder "${rem.title}" scheduled`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateReminder = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reminders: ws.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },
    [updateActiveWorkspace]
  );

  const toggleReminderComplete = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reminders: ws.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
      }));
    },
    [updateActiveWorkspace]
  );

  const deleteReminder = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reminders: ws.reminders.filter((r) => r.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  // Enhanced Savings Goals (history-tracked; does not double-count as income/expense)
  const addSavingsGoal = useCallback(
    (goal) => {
      const initialSaved = Math.max(0, Number(goal.saved || 0));
      const newGoal = {
        id: uid(),
        name: goal.name,
        target: Math.max(1, Number(goal.target)),
        saved: initialSaved,
        deadline: goal.deadline || toLocalDateKey(new Date()),
        icon: goal.icon || 'PiggyBank',
        color: goal.color || '#D6AD60',
        description: goal.description || '',
        history:
          initialSaved > 0
            ? [{ id: uid(), type: 'deposit', amount: initialSaved, date: toLocalDateKey(new Date()), notes: 'Opening balance' }]
            : [],
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        savingsGoals: [...(ws.savingsGoals || []), newGoal],
      }));
      pushToast(`Savings goal "${goal.name}" created`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateSavingsGoal = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        savingsGoals: (ws.savingsGoals || []).map((g) =>
          g.id === id
            ? {
                ...g,
                ...patch,
                target: patch.target != null ? Math.max(1, Number(patch.target)) : g.target,
              }
            : g
        ),
      }));
      pushToast('Savings goal updated', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const contributeToGoal = useCallback(
    (id, amount, notes = 'Manual allocation') => {
      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        savingsGoals: (ws.savingsGoals || []).map((g) => {
          if (g.id !== id) return g;
          const nextSaved = Number((Number(g.saved || 0) + amt).toFixed(2));
          if (nextSaved >= g.target && Number(g.saved || 0) < g.target) {
            pushToast(`Goal achieved: "${g.name}" reached 100%!`, 'gold');
          }
          return {
            ...g,
            saved: nextSaved,
            history: [
              { id: uid(), type: 'deposit', amount: amt, date: toLocalDateKey(new Date()), notes },
              ...(g.history || []),
            ],
          };
        }),
      }));
      pushToast('Added to savings goal', 'success');
    },
    [updateActiveWorkspace, pushToast]
  );

  const withdrawFromGoal = useCallback(
    (id, amount, notes = 'Goal withdrawal') => {
      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        savingsGoals: (ws.savingsGoals || []).map((g) => {
          if (g.id !== id) return g;
          const actual = Math.min(Number(g.saved || 0), amt);
          if (actual <= 0) return g;
          return {
            ...g,
            saved: Number((Number(g.saved || 0) - actual).toFixed(2)),
            history: [
              { id: uid(), type: 'withdraw', amount: actual, date: toLocalDateKey(new Date()), notes },
              ...(g.history || []),
            ],
          };
        }),
      }));
      pushToast('Withdrew from savings goal', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteSavingsGoal = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        savingsGoals: (ws.savingsGoals || []).filter((g) => g.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  // Subscriptions CRUD & Duplicate-Safe Renewal Confirmation
  const addSubscription = useCallback(
    (sub) => {
      const amt = Number(sub.amount);
      if (!Number.isFinite(amt) || amt <= 0) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        subscriptions: [
          {
            id: uid(),
            status: 'Active',
            lastPostedRenewalDate: null,
            ...sub,
            amount: amt,
          },
          ...(ws.subscriptions || []),
        ],
      }));
      pushToast(`Subscription "${sub.name}" added`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateSubscription = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        subscriptions: (ws.subscriptions || []).map((s) =>
          s.id === id ? { ...s, ...patch, amount: patch.amount != null ? Number(patch.amount) : s.amount } : s
        ),
      }));
      pushToast('Subscription updated', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteSubscription = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        subscriptions: (ws.subscriptions || []).filter((s) => s.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  const confirmSubscriptionRenewal = useCallback(
    (subId) => {
      updateActiveWorkspace((ws) => {
        const sub = (ws.subscriptions || []).find((s) => s.id === subId);
        if (!sub) return ws;
        const renewalDate = sub.nextRenewalDate || toLocalDateKey(new Date());
        // Duplicate prevention guard
        const alreadyPosted =
          sub.lastPostedRenewalDate === renewalDate ||
          ws.transactions.some(
            (t) => t.subscriptionId === sub.id && t.date === renewalDate
          );
        if (alreadyPosted) {
          pushToast(`Renewal for "${sub.name}" (${renewalDate}) was already recorded`, 'warning');
          return ws;
        }

        const tx = {
          id: uid(),
          subscriptionId: sub.id,
          name: `${sub.name} Renewal`,
          amount: Number(sub.amount),
          originalAmount: Number(sub.amount),
          originalCurrency: appState?.currency || 'USD',
          exchangeRate: 1,
          type: 'expense',
          categoryId: sub.categoryId || 'cat-subs',
          walletId: sub.walletId || ws.wallets[0]?.id,
          paymentMethod: sub.paymentMethod || 'Auto-Pay',
          date: renewalDate,
          time: '08:00',
          notes: `Confirmed ${sub.frequency} subscription renewal`,
        };

        // Advance nextRenewalDate cleanly
        const d = new Date(`${renewalDate}T12:00:00`);
        if (sub.frequency === 'Weekly') d.setDate(d.getDate() + 7);
        else if (sub.frequency === 'Quarterly') d.setMonth(d.getMonth() + 3);
        else if (sub.frequency === 'Yearly') d.setFullYear(d.getFullYear() + 1);
        else d.setMonth(d.getMonth() + 1);
        const nextDate = toLocalDateKey(d);

        const nextWallets = applyWalletDelta(ws.wallets, tx.walletId, 'expense', tx.amount, false);
        pushToast(`Confirmed "${sub.name}" renewal & updated ledger`, 'gold');
        return {
          ...ws,
          wallets: nextWallets,
          transactions: [tx, ...ws.transactions],
          subscriptions: (ws.subscriptions || []).map((s) =>
            s.id === sub.id
              ? { ...s, lastPostedRenewalDate: renewalDate, nextRenewalDate: nextDate }
              : s
          ),
        };
      });
    },
    [updateActiveWorkspace, appState?.currency, pushToast]
  );

  // Digital Money Envelopes (allocations never count as income/expense)
  const addEnvelope = useCallback(
    (env) => {
      const alloc = Math.max(0, Number(env.allocated || 0));
      updateActiveWorkspace((ws) => ({
        ...ws,
        envelopes: [
          ...(ws.envelopes || []),
          {
            id: uid(),
            name: env.name,
            categoryId: env.categoryId || 'cat-other',
            allocated: alloc,
            color: env.color || '#A855F7',
            icon: env.icon || 'Wallet',
            notes: env.notes || '',
          },
        ],
      }));
      pushToast(`Envelope "${env.name}" created`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const updateEnvelope = useCallback(
    (id, patch) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        envelopes: (ws.envelopes || []).map((e) =>
          e.id === id
            ? { ...e, ...patch, allocated: patch.allocated != null ? Math.max(0, Number(patch.allocated)) : e.allocated }
            : e
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const deleteEnvelope = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        envelopes: (ws.envelopes || []).filter((e) => e.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  const transferBetweenEnvelopes = useCallback(
    ({ fromId, toId, amount }) => {
      const amt = Number(amount);
      if (!fromId || !toId || fromId === toId || !Number.isFinite(amt) || amt <= 0) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        envelopes: (ws.envelopes || []).map((e) => {
          if (e.id === fromId) return { ...e, allocated: Math.max(0, Number((e.allocated - amt).toFixed(2))) };
          if (e.id === toId) return { ...e, allocated: Number((e.allocated + amt).toFixed(2)) };
          return e;
        }),
      }));
      pushToast('Envelope allocation transferred', 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  // Smart Receipts
  const saveReceiptAndTransaction = useCallback(
    (receiptInput, txInput) => {
      const receiptId = uid();
      const txId = uid();
      const baseCurrency = appState?.currency || 'USD';
      const amt = Number(txInput.amount);
      if (!Number.isFinite(amt) || amt <= 0) return;

      const tx = {
        id: txId,
        receiptId,
        name: txInput.name,
        amount: amt,
        originalAmount: amt,
        originalCurrency: baseCurrency,
        exchangeRate: 1,
        type: 'expense',
        categoryId: txInput.categoryId,
        envelopeId: txInput.envelopeId || null,
        walletId: txInput.walletId,
        paymentMethod: txInput.paymentMethod || 'SpendX Card',
        date: txInput.date || toLocalDateKey(new Date()),
        time: txInput.time || '12:00',
        notes: txInput.notes || 'Scanned receipt',
      };

      const receiptRecord = {
        id: receiptId,
        merchant: receiptInput.merchant || txInput.name,
        date: tx.date,
        total: amt,
        tax: Number(receiptInput.tax || 0),
        items: Array.isArray(receiptInput.items) ? receiptInput.items : [],
        categoryId: tx.categoryId,
        confidence: receiptInput.confidence ?? null,
        signature: receiptInput.signature || `${(receiptInput.merchant || '').toLowerCase()}|${tx.date}|${amt}`,
        imageDataUrl: receiptInput.imageDataUrl || '',
        fileName: receiptInput.fileName || 'receipt',
        linkedTransactionId: txId,
        createdAt: new Date().toISOString(),
      };

      updateActiveWorkspace((ws) => ({
        ...ws,
        wallets: applyWalletDelta(ws.wallets, tx.walletId, 'expense', tx.amount, false),
        transactions: [tx, ...ws.transactions],
        receipts: [receiptRecord, ...(ws.receipts || [])],
      }));
      pushToast(`Receipt & transaction "${tx.name}" saved`, 'gold');
    },
    [appState?.currency, updateActiveWorkspace, pushToast]
  );

  const attachReceiptToTransaction = useCallback(
    (receiptInput, transactionId) => {
      const receiptId = uid();
      const receiptRecord = {
        id: receiptId,
        merchant: receiptInput.merchant || 'Attached Receipt',
        date: receiptInput.date || toLocalDateKey(new Date()),
        total: Number(receiptInput.total || 0),
        tax: Number(receiptInput.tax || 0),
        items: Array.isArray(receiptInput.items) ? receiptInput.items : [],
        categoryId: receiptInput.categoryId || 'cat-other',
        confidence: receiptInput.confidence ?? null,
        signature: receiptInput.signature || `${receiptId}`,
        imageDataUrl: receiptInput.imageDataUrl || '',
        fileName: receiptInput.fileName || 'receipt',
        linkedTransactionId: transactionId,
        createdAt: new Date().toISOString(),
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        receipts: [receiptRecord, ...(ws.receipts || [])],
        transactions: ws.transactions.map((t) =>
          t.id === transactionId ? { ...t, receiptId } : t
        ),
      }));
      pushToast('Receipt attached to existing transaction', 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteReceipt = useCallback(
    (id) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        receipts: (ws.receipts || []).filter((r) => r.id !== id),
      }));
    },
    [updateActiveWorkspace]
  );

  // Unusual Spending Detection Dismissals
  const dismissAnomaly = useCallback(
    (anomalyId) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        dismissedAnomalies: Array.from(new Set([...(ws.dismissedAnomalies || []), anomalyId])),
      }));
      pushToast('Alert marked as reviewed', 'info');
    },
    [updateActiveWorkspace, pushToast]
  );

  const resetDismissedAnomalies = useCallback(() => {
    updateActiveWorkspace((ws) => ({ ...ws, dismissedAnomalies: [] }));
  }, [updateActiveWorkspace]);

  // Safe-to-Spend Reserve Override
  const updateReservedSavingsOverride = useCallback(
    (amount) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        reservedSavingsOverride: amount === '' || amount == null ? undefined : Math.max(0, Number(amount)),
      }));
      pushToast('Safe-to-Spend savings reserve updated', 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  // Split Bills & Shared Expenses
  const createSplitGroup = useCallback(
    ({ name, type, icon, description, memberNames }) => {
      const members = [
        { id: `m-${uid().slice(0, 6)}`, name: 'You', isSelf: true },
        ...memberNames
          .map((n) => n.trim())
          .filter((n) => n && n.toLowerCase() !== 'you')
          .map((n) => ({ id: `m-${uid().slice(0, 6)}`, name: n, isSelf: false })),
      ];
      const grp = {
        id: uid(),
        name,
        type: type || 'Friends',
        icon: icon || 'Users',
        description: description || '',
        members,
        expenses: [],
        settlements: [],
      };
      updateActiveWorkspace((ws) => ({
        ...ws,
        splitGroups: [grp, ...(ws.splitGroups || [])],
      }));
      pushToast(`Split group "${name}" created`, 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteSplitGroup = useCallback(
    (groupId) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        splitGroups: (ws.splitGroups || []).filter((g) => g.id !== groupId),
      }));
    },
    [updateActiveWorkspace]
  );

  const addSplitExpense = useCallback(
    (groupId, expenseInput, recordInLedger = false, walletId = null) => {
      const amt = Number(expenseInput.amount);
      if (!Number.isFinite(amt) || amt <= 0) return;

      updateActiveWorkspace((ws) => {
        const grp = (ws.splitGroups || []).find((g) => g.id === groupId);
        if (!grp) return ws;
        const expenseId = uid();
        const selfMember = grp.members.find((m) => m.isSelf);
        let linkedTransactionId = null;
        let nextTransactions = ws.transactions;
        let nextWallets = ws.wallets;

        // Only record to main ledger if You paid and user opted in, with duplicate guard
        if (recordInLedger && selfMember && expenseInput.paidById === selfMember.id) {
          const selfSplit = (expenseInput.splits || []).find((sp) => sp.memberId === selfMember.id);
          const yourShare = Number(selfSplit?.amount ?? amt);
          const alreadyExists = ws.transactions.some((t) => t.splitExpenseId === expenseId);
          if (!alreadyExists && yourShare > 0) {
            linkedTransactionId = uid();
            const targetWalletId = walletId || ws.wallets[0]?.id;
            const tx = {
              id: linkedTransactionId,
              splitExpenseId: expenseId,
              name: `${expenseInput.title} (Your Share)`,
              amount: Number(yourShare.toFixed(2)),
              originalAmount: Number(yourShare.toFixed(2)),
              originalCurrency: appState?.currency || 'USD',
              exchangeRate: 1,
              type: 'expense',
              categoryId: expenseInput.categoryId || 'cat-other',
              walletId: targetWalletId,
              paymentMethod: 'Split Expense',
              date: expenseInput.date || toLocalDateKey(new Date()),
              time: '12:00',
              notes: `Shared in ${grp.name}`,
            };
            nextTransactions = [tx, ...ws.transactions];
            nextWallets = applyWalletDelta(ws.wallets, targetWalletId, 'expense', tx.amount, false);
          }
        }

        const newExp = {
          id: expenseId,
          ...expenseInput,
          amount: amt,
          linkedTransactionId,
        };

        return {
          ...ws,
          transactions: nextTransactions,
          wallets: nextWallets,
          splitGroups: (ws.splitGroups || []).map((g) =>
            g.id === groupId ? { ...g, expenses: [newExp, ...(g.expenses || [])] } : g
          ),
        };
      });
      pushToast(`Shared expense "${expenseInput.title}" added`, 'gold');
    },
    [appState?.currency, updateActiveWorkspace, pushToast]
  );

  const recordSplitSettlement = useCallback(
    (groupId, { fromId, toId, amount, notes = 'Settled balance' }) => {
      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        splitGroups: (ws.splitGroups || []).map((g) => {
          if (g.id !== groupId) return g;
          const todayKey = toLocalDateKey(new Date());
          // Prevent accidental double-click duplicate settlement on same day & amount
          const dup = (g.settlements || []).some(
            (s) => s.fromId === fromId && s.toId === toId && Number(s.amount) === amt && s.date === todayKey && s.notes === notes
          );
          if (dup) return g;
          return {
            ...g,
            settlements: [
              { id: uid(), fromId, toId, amount: Number(amt.toFixed(2)), date: todayKey, notes },
              ...(g.settlements || []),
            ],
          };
        }),
      }));
      pushToast('Settlement recorded', 'success');
    },
    [updateActiveWorkspace, pushToast]
  );

  const deleteSplitExpense = useCallback(
    (groupId, expenseId) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        splitGroups: (ws.splitGroups || []).map((g) =>
          g.id === groupId
            ? { ...g, expenses: (g.expenses || []).filter((e) => e.id !== expenseId) }
            : g
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  // Workspaces
  const switchWorkspace = useCallback(
    (wsId) => {
      updateState((prev) => ({ ...prev, activeWorkspaceId: wsId }));
    },
    [updateState]
  );

  const createWorkspace = useCallback(
    ({ name, type, icon, accent, monthlyBudget }) => {
      const newWs = {
        id: uid(),
        name,
        type,
        icon: icon || 'Briefcase',
        accent: accent || '#A855F7',
        monthlyBudget: Number(monthlyBudget || 3500),
        card: {
          holder: (appState?.profile?.name || 'SPENDX MEMBER').toUpperCase(),
          maskedNumber: `•••• •••• •••• ${Math.floor(1000 + Math.random() * 9000)}`,
          expiry: '10/30',
          cvvPlaceholder: '•••',
          tier: `SpendX ${type} Reserve`,
          limit: 20000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
        wallets: [
          {
            id: uid(),
            name: `${name} Checking`,
            type: 'Bank Account',
            balance: 0,
            color: accent || '#7029D9',
            institution: 'SpendX Vault',
          },
        ],
        transactions: [],
        scheduledTransactions: [],
        reminders: [],
        savingsGoals: [],
        subscriptions: [],
        envelopes: [],
        receipts: [],
        splitGroups: [],
        dismissedAnomalies: [],
      };
      updateState((prev) => ({
        ...prev,
        workspaces: [...prev.workspaces, newWs],
        activeWorkspaceId: newWs.id,
      }));
      pushToast(`Workspace "${name}" activated`, 'gold');
    },
    [appState?.profile?.name, updateState, pushToast]
  );

  const deleteWorkspace = useCallback(
    (wsId) => {
      updateState((prev) => {
        if (prev.workspaces.length <= 1) return prev;
        const remaining = prev.workspaces.filter((w) => w.id !== wsId);
        return {
          ...prev,
          workspaces: remaining,
          activeWorkspaceId: prev.activeWorkspaceId === wsId ? remaining[0].id : prev.activeWorkspaceId,
        };
      });
    },
    [updateState]
  );

  const updateMonthlyBudget = useCallback(
    (amount) => {
      updateActiveWorkspace((ws) => ({ ...ws, monthlyBudget: Number(amount || 0) }));
      pushToast('Monthly budget updated', 'gold');
    },
    [updateActiveWorkspace, pushToast]
  );

  const setTheme = useCallback(
    (nextTheme) => {
      updateState((prev) => ({ ...prev, theme: nextTheme }));
    },
    [updateState]
  );

  const toggleTheme = useCallback(() => {
    updateState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, [updateState]);

  const setCurrency = useCallback(
    (nextCurrency, convertExisting = false) => {
      updateState((prev) => {
        const oldCurrency = prev.currency || 'USD';
        if (convertExisting && oldCurrency !== nextCurrency) {
          return convertStateCurrency(prev, oldCurrency, nextCurrency);
        }
        return { ...prev, currency: nextCurrency };
      });
      pushToast(
        convertExisting
          ? `Currency converted & switched to ${nextCurrency}`
          : `Currency switched to ${nextCurrency}`,
        'info'
      );
    },
    [updateState, pushToast]
  );

  const updateProfile = useCallback(
    (profilePatch) => {
      updateState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...profilePatch },
      }));
      pushToast('Profile settings saved', 'gold');
    },
    [updateState, pushToast]
  );

  const restoreBackup = useCallback(
    async (backupData) => {
      if (!backupData || !Array.isArray(backupData.workspaces) || backupData.workspaces.length === 0) {
        throw new Error('Invalid SpendX backup file');
      }
      if (!appState?.isDemo) {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
          const res = await fetch('/api/restore', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ backup: backupData }),
          });
          if (res.ok) {
            const data = await res.json();
            setAppState(data.state);
            localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data.state));
            pushToast('Backup restored to your account', 'gold');
            return;
          }
        }
      }
      updateState(() => ({ ...backupData, isDemo: Boolean(appState?.isDemo) }));
      pushToast('Backup restored', 'gold');
    },
    [appState?.isDemo, updateState, pushToast]
  );

  // Derived Smart Notifications (Budgets + Overdue/Upcoming Reminders)
  const notifications = useMemo(() => {
    if (!activeWorkspace) return [];
    const list = [];
    const todayKey = toLocalDateKey(new Date());
    const ym = todayKey.slice(0, 7);

    // Monthly budget checks
    const monthExpenses = activeWorkspace.transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(ym))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    if (activeWorkspace.monthlyBudget > 0) {
      const pct = (monthExpenses / activeWorkspace.monthlyBudget) * 100;
      if (pct >= 100) {
        list.push({
          id: `notif-mb-over-${activeWorkspace.id}`,
          title: 'Monthly Budget Exceeded',
          detail: `${activeWorkspace.name} spending is at ${pct.toFixed(0)}% of your monthly budget.`,
          severity: 'danger',
          targetPage: 'budgets',
        });
      } else if (pct >= 80) {
        list.push({
          id: `notif-mb-warn-${activeWorkspace.id}`,
          title: 'Approaching Monthly Limit',
          detail: `${activeWorkspace.name} has used ${pct.toFixed(0)}% of its monthly budget.`,
          severity: 'warning',
          targetPage: 'budgets',
        });
      }
    }

    // Category limit checks
    activeWorkspace.categories.forEach((cat) => {
      if (!cat.budget) return;
      const spent = activeWorkspace.transactions
        .filter((t) => t.type === 'expense' && t.categoryId === cat.id && t.date.startsWith(ym))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const pct = (spent / cat.budget) * 100;
      if (pct >= 100) {
        list.push({
          id: `notif-cat-over-${cat.id}`,
          title: `${cat.name} Over Budget`,
          detail: `Exceeded by ${(pct - 100).toFixed(0)}% this month.`,
          severity: 'danger',
          targetPage: 'budgets',
        });
      } else if (pct >= 85) {
        list.push({
          id: `notif-cat-warn-${cat.id}`,
          title: `${cat.name} Near Limit`,
          detail: `${pct.toFixed(0)}% of category budget utilized.`,
          severity: 'warning',
          targetPage: 'budgets',
        });
      }
    });

    // Reminders overdue or due soon
    const in3Days = new Date();
    in3Days.setDate(in3Days.getDate() + 3);
    const soonKey = toLocalDateKey(in3Days);

    activeWorkspace.reminders
      .filter((r) => !r.completed)
      .forEach((rem) => {
        if (rem.dueDate < todayKey) {
          list.push({
            id: `notif-rem-od-${rem.id}`,
            title: `Overdue: ${rem.title}`,
            detail: `Was due on ${rem.dueDate} at ${rem.dueTime || '12:00'}.`,
            severity: 'danger',
            targetPage: 'reminders',
          });
        } else if (rem.dueDate <= soonKey) {
          list.push({
            id: `notif-rem-soon-${rem.id}`,
            title: `Upcoming: ${rem.title}`,
            detail: `Due ${rem.dueDate === todayKey ? 'Today' : rem.dueDate} (${rem.kind}).`,
            severity: 'gold',
            targetPage: 'reminders',
          });
        }
      });

    // Digital Envelope threshold alerts (80%, 90%, 100%)
    computeEnvelopeMetrics(activeWorkspace).forEach((env) => {
      if (env.pct >= 100) {
        list.push({
          id: `notif-env-100-${env.id}`,
          title: `Envelope Exceeded: ${env.name}`,
          detail: `${env.pct.toFixed(0)}% of envelope budget spent.`,
          severity: 'danger',
          targetPage: 'envelopes',
        });
      } else if (env.pct >= 90) {
        list.push({
          id: `notif-env-90-${env.id}`,
          title: `Envelope Critical (90%+): ${env.name}`,
          detail: `${env.pct.toFixed(0)}% utilized this month.`,
          severity: 'warning',
          targetPage: 'envelopes',
        });
      } else if (env.pct >= 80) {
        list.push({
          id: `notif-env-80-${env.id}`,
          title: `Envelope Watch (80%+): ${env.name}`,
          detail: `${env.pct.toFixed(0)}% utilized this month.`,
          severity: 'gold',
          targetPage: 'envelopes',
        });
      }
    });

    // Unusual Spending Detection alerts
    detectSpendingAnomalies(activeWorkspace)
      .filter((a) => !a.dismissed && a.severity !== 'Informational')
      .slice(0, 3)
      .forEach((a) => {
        list.push({
          id: `notif-anom-${a.id}`,
          title: a.title,
          detail: a.reason,
          severity: a.severity === 'High Priority' ? 'danger' : 'warning',
          targetPage: 'anomalies',
        });
      });

    return list.filter((n) => !dismissedNotifs.includes(n.id));
  }, [activeWorkspace, dismissedNotifs]);

  const dismissNotification = useCallback((id) => {
    setDismissedNotifs((prev) => [...prev, id]);
  }, []);

  const value = {
    appState,
    activeWorkspace,
    authMode,
    authUser,
    loadingSession,
    theme,
    currency: appState?.currency || 'USD',
    syncStatus,
    activePage,
    setActivePage,
    dateRange,
    setDateRange,
    customRange,
    setCustomRange,
    globalSearch,
    setGlobalSearch,
    toasts,
    pushToast,
    notifications,
    dismissNotification,
    enterDemoMode,
    login,
    register,
    logout,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addScheduledTransaction,
    deleteScheduledTransaction,
    postScheduledTransaction,
    addWallet,
    updateWallet,
    deleteWallet,
    transferBetweenWallets,
    addCategory,
    updateCategory,
    deleteCategory,
    addReminder,
    updateReminder,
    toggleReminderComplete,
    deleteReminder,
    addSavingsGoal,
    updateSavingsGoal,
    contributeToGoal,
    withdrawFromGoal,
    deleteSavingsGoal,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    confirmSubscriptionRenewal,
    addEnvelope,
    updateEnvelope,
    deleteEnvelope,
    transferBetweenEnvelopes,
    saveReceiptAndTransaction,
    attachReceiptToTransaction,
    deleteReceipt,
    dismissAnomaly,
    resetDismissedAnomalies,
    updateReservedSavingsOverride,
    createSplitGroup,
    deleteSplitGroup,
    addSplitExpense,
    recordSplitSettlement,
    deleteSplitExpense,
    switchWorkspace,
    createWorkspace,
    deleteWorkspace,
    updateMonthlyBudget,
    setTheme,
    toggleTheme,
    setCurrency,
    updateProfile,
    restoreBackup,
  };

  return <SpendXContext.Provider value={value}>{children}</SpendXContext.Provider>;
}

export function useSpendX() {
  const ctx = useContext(SpendXContext);
  if (!ctx) throw new Error('useSpendX must be used inside SpendXProvider');
  return ctx;
}
