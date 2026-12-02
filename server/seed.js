import crypto from 'crypto';

const uid = () => crypto.randomUUID();

const USD_RATES = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 84.5,
  JPY: 152,
  CAD: 1.39,
  AUD: 1.53,
  AED: 3.67,
  SGD: 1.34,
};

export function scaleStateToCurrency(state, targetCurrency = 'USD') {
  const rate = USD_RATES[targetCurrency] || 1;
  if (rate === 1) return { ...state, currency: targetCurrency };
  const s = (v) => Number(((Number(v) || 0) * rate).toFixed(2));
  return {
    ...state,
    currency: targetCurrency,
    profile: {
      ...state.profile,
      monthlySavingsTarget: s(state.profile?.monthlySavingsTarget),
    },
    workspaces: (state.workspaces || []).map((ws) => ({
      ...ws,
      monthlyBudget: s(ws.monthlyBudget),
      card: ws.card ? { ...ws.card, limit: s(ws.card.limit) } : ws.card,
      categories: (ws.categories || []).map((c) => ({ ...c, budget: Math.round(s(c.budget)) })),
      wallets: (ws.wallets || []).map((w) => ({ ...w, balance: s(w.balance) })),
      transactions: (ws.transactions || []).map((t) => ({ ...t, amount: s(t.amount) })),
      scheduledTransactions: (ws.scheduledTransactions || []).map((st) => ({ ...st, amount: s(st.amount) })),
      reminders: (ws.reminders || []).map((r) => ({ ...r, amount: s(r.amount) })),
      subscriptions: (ws.subscriptions || []).map((sub) => ({ ...sub, amount: s(sub.amount) })),
      envelopes: (ws.envelopes || []).map((env) => ({ ...env, allocated: s(env.allocated) })),
      receipts: (ws.receipts || []).map((r) => ({ ...r, total: s(r.total), tax: s(r.tax) })),
      splitGroups: (ws.splitGroups || []).map((grp) => ({
        ...grp,
        expenses: (grp.expenses || []).map((ex) => ({
          ...ex,
          amount: s(ex.amount),
          splits: (ex.splits || []).map((sp) => ({ ...sp, amount: s(sp.amount) })),
        })),
        settlements: (grp.settlements || []).map((st) => ({ ...st, amount: s(st.amount) })),
      })),
      savingsGoals: (ws.savingsGoals || []).map((g) => ({
        ...g,
        target: s(g.target),
        saved: s(g.saved),
        history: (g.history || []).map((h) => ({ ...h, amount: s(h.amount) })),
      })),
    })),
  };
}

export function normalizeState(state) {
  if (!state || !Array.isArray(state.workspaces)) return state;
  return {
    ...state,
    workspaces: state.workspaces.map((ws) => ({
      ...ws,
      transactions: Array.isArray(ws.transactions) ? ws.transactions : [],
      scheduledTransactions: Array.isArray(ws.scheduledTransactions) ? ws.scheduledTransactions : [],
      reminders: Array.isArray(ws.reminders) ? ws.reminders : [],
      subscriptions: Array.isArray(ws.subscriptions) ? ws.subscriptions : [],
      envelopes: Array.isArray(ws.envelopes) ? ws.envelopes : [],
      receipts: Array.isArray(ws.receipts) ? ws.receipts : [],
      splitGroups: Array.isArray(ws.splitGroups) ? ws.splitGroups : [],
      dismissedAnomalies: Array.isArray(ws.dismissedAnomalies) ? ws.dismissedAnomalies : [],
      savingsGoals: (Array.isArray(ws.savingsGoals) ? ws.savingsGoals : []).map((g) => ({
        icon: 'PiggyBank',
        description: '',
        history: [],
        ...g,
      })),
    })),
  };
}

function isoDateOffset(daysOffset, referenceDate = new Date()) {
  const d = new Date(referenceDate);
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthOffsetDate(monthsOffset, dayOfMonth = 15, referenceDate = new Date()) {
  const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + monthsOffset, dayOfMonth);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DEFAULT_CATEGORIES = [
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

export function createFreshUserState(user = {}) {
  const personalId = 'ws-personal';
  const currency = user.currency || 'USD';
  const baseState = {
    isDemo: false,
    theme: 'dark',
    currency: 'USD',
    activeWorkspaceId: personalId,
    profile: {
      name: user.name || 'SpendX Member',
      email: user.email || '',
      role: 'Private Wealth Member',
      monthlySavingsTarget: 1500,
    },
    workspaces: [
      {
        id: personalId,
        name: 'Personal',
        type: 'Personal',
        icon: 'User',
        accent: '#A855F7',
        monthlyBudget: 4000,
        card: {
          holder: (user.name || 'SPENDX MEMBER').toUpperCase(),
          maskedNumber: '•••• •••• •••• 8492',
          expiry: '09/29',
          cvvPlaceholder: '•••',
          tier: 'SpendX Obsidian Metal',
          limit: 15000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
        wallets: [
          {
            id: 'wal-bank-1',
            name: 'Primary Checking',
            type: 'Bank Account',
            balance: 0,
            color: '#7029D9',
            institution: 'SpendX Vault',
          },
          {
            id: 'wal-cash-1',
            name: 'Everyday Cash',
            type: 'Cash',
            balance: 0,
            color: '#D6AD60',
            institution: 'Physical Wallet',
          },
        ],
        transactions: [],
        scheduledTransactions: [],
        reminders: [],
        savingsGoals: [],
        subscriptions: [],
        envelopes: [
          { id: uid(), name: 'Food & Dining', categoryId: 'cat-food', allocated: 650, color: '#D6AD60', icon: 'Utensils', notes: 'Everyday dining & groceries' },
          { id: uid(), name: 'Transport', categoryId: 'cat-transport', allocated: 300, color: '#38BDF8', icon: 'Car', notes: 'Commute & fuel' },
          { id: uid(), name: 'Shopping', categoryId: 'cat-shopping', allocated: 500, color: '#A855F7', icon: 'ShoppingBag', notes: 'Discretionary purchases' },
        ],
        receipts: [],
        splitGroups: [],
        dismissedAnomalies: [],
      },
    ],
  };
  return scaleStateToCurrency(baseState, currency);
}

export function createDemoState() {
  const now = new Date();
  const todayStr = isoDateOffset(0, now);
  const yestStr = isoDateOffset(-1, now);
  const twoDaysStr = isoDateOffset(-2, now);
  const threeDaysStr = isoDateOffset(-3, now);
  const fourDaysStr = isoDateOffset(-4, now);
  const fiveDaysStr = isoDateOffset(-5, now);
  const sixDaysStr = isoDateOffset(-6, now);

  const personalWallets = [
    { id: 'wal-p-bank', name: 'Chase Sapphire Checking', type: 'Bank Account', balance: 14820.5, color: '#7029D9', institution: 'Chase Private' },
    { id: 'wal-p-save', name: 'SpendX High-Yield Reserve', type: 'Savings Account', balance: 28450.0, color: '#D6AD60', institution: 'SpendX Treasury' },
    { id: 'wal-p-cc', name: 'SpendX Obsidian Black', type: 'Credit Card', balance: 2140.75, color: '#A855F7', institution: 'SpendX Metal' },
    { id: 'wal-p-dc', name: 'Platinum Debit Card', type: 'Debit Card', balance: 3290.2, color: '#38BDF8', institution: 'Mercury Personal' },
    { id: 'wal-p-dig', name: 'Apple Pay / Digital Vault', type: 'Digital Wallet', balance: 965.4, color: '#34D399', institution: 'Apple Cash' },
    { id: 'wal-p-cash', name: 'Cash Reserve', type: 'Cash', balance: 420.0, color: '#F4D58D', institution: 'Physical' },
  ];

  const personalTransactions = [
    { id: uid(), name: 'Senior Product Salary', amount: 6850, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(0, 1, now), time: '09:00', notes: 'Monthly base payroll' },
    { id: uid(), name: 'Dividend Payout — VOO', amount: 420.5, type: 'income', categoryId: 'cat-invest', walletId: 'wal-p-save', paymentMethod: 'ACH Transfer', date: monthOffsetDate(0, 5, now), time: '10:30', notes: 'Quarterly ETF distribution' },
    { id: uid(), name: 'Advisory Bonus', amount: 1250, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Wire Transfer', date: yestStr, time: '14:15', notes: 'Q4 design review consulting' },

    // Recent 7-day spread so Today, This Week, and Card Weekly Graph are super rich
    { id: uid(), name: 'Blue Bottle Artisanal Coffee', amount: 14.8, type: 'expense', categoryId: 'cat-food', walletId: 'wal-p-dig', paymentMethod: 'Apple Pay', date: todayStr, time: '08:42', notes: 'Matcha & espresso' },
    { id: uid(), name: 'Equinox Wellness Club', amount: 215.0, type: 'expense', categoryId: 'cat-health', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: todayStr, time: '11:15', notes: 'Monthly membership' },
    { id: uid(), name: 'Whole Foods Organic Market', amount: 138.45, type: 'expense', categoryId: 'cat-food', walletId: 'wal-p-dc', paymentMethod: 'Debit Card', date: yestStr, time: '18:20', notes: 'Weekly groceries' },
    { id: uid(), name: 'Uber Black Airport Ride', amount: 64.5, type: 'expense', categoryId: 'cat-transport', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: yestStr, time: '21:05', notes: 'Evening transfer' },
    { id: uid(), name: 'Apple One Premier & Cloud', amount: 37.95, type: 'expense', categoryId: 'cat-subs', walletId: 'wal-p-cc', paymentMethod: 'Auto-Pay', date: twoDaysStr, time: '06:00', notes: 'Family bundle subscription' },
    { id: uid(), name: 'Nobu Tasting Dinner', amount: 245.0, type: 'expense', categoryId: 'cat-food', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: twoDaysStr, time: '20:30', notes: 'Client & partner dinner' },
    { id: uid(), name: 'Sony Studio Headphones', amount: 349.0, type: 'expense', categoryId: 'cat-shopping', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: threeDaysStr, time: '15:40', notes: 'Noise-canceling upgrade' },
    { id: uid(), name: 'ConEdison Electric & Fiber', amount: 162.8, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'Auto-Debit', date: fourDaysStr, time: '09:10', notes: 'Utility & Gigabit Fiber' },
    { id: uid(), name: 'MasterClass & O’Reilly', amount: 89.0, type: 'expense', categoryId: 'cat-education', walletId: 'wal-p-dc', paymentMethod: 'Debit Card', date: fourDaysStr, time: '13:25', notes: 'Annual learning pass' },
    { id: uid(), name: 'IMAX Private Screening', amount: 52.0, type: 'expense', categoryId: 'cat-entertainment', walletId: 'wal-p-dig', paymentMethod: 'Apple Pay', date: fiveDaysStr, time: '19:50', notes: 'Weekend cinema tickets' },
    { id: uid(), name: 'Aesop Skincare & Grooming', amount: 118.0, type: 'expense', categoryId: 'cat-personal', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: fiveDaysStr, time: '16:10', notes: 'Restock essentials' },
    { id: uid(), name: 'Index Fund Auto-Invest', amount: 750.0, type: 'expense', categoryId: 'cat-invest', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: sixDaysStr, time: '09:30', notes: 'Weekly S&P 500 allocation' },
    { id: uid(), name: 'Delta Comfort+ Flight', amount: 412.0, type: 'expense', categoryId: 'cat-travel', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(0, 7, now), time: '11:45', notes: 'SF Summit trip' },

    // Previous Months (for monthly comparison, yearly overview, savings growth)
    { id: uid(), name: 'Monthly Salary', amount: 6850, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(-1, 1, now), time: '09:00', notes: 'Salary' },
    { id: uid(), name: 'Side Equity Vesting', amount: 950, type: 'income', categoryId: 'cat-invest', walletId: 'wal-p-save', paymentMethod: 'Wire Transfer', date: monthOffsetDate(-1, 14, now), time: '12:00', notes: 'Vesting payout' },
    { id: uid(), name: 'Apartment Rent & HOA', amount: 1950, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-1, 3, now), time: '08:00', notes: 'Monthly residence' },
    { id: uid(), name: 'Dining & Groceries', amount: 780, type: 'expense', categoryId: 'cat-food', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-1, 12, now), time: '19:15', notes: 'Monthly food total' },
    { id: uid(), name: 'Luxury Wardrobe', amount: 620, type: 'expense', categoryId: 'cat-shopping', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-1, 18, now), time: '15:30', notes: 'Autumn collection' },
    { id: uid(), name: 'Boutique Hotel Weekend', amount: 540, type: 'expense', categoryId: 'cat-travel', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-1, 22, now), time: '14:00', notes: 'Napa getaway' },
    { id: uid(), name: 'Index Fund Allocation', amount: 800, type: 'expense', categoryId: 'cat-invest', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-1, 25, now), time: '09:30', notes: 'Monthly investment' },

    { id: uid(), name: 'Monthly Salary', amount: 6600, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(-2, 1, now), time: '09:00', notes: 'Salary' },
    { id: uid(), name: 'Rent & Utilities', amount: 2100, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-2, 3, now), time: '08:00', notes: 'Monthly residence' },
    { id: uid(), name: 'Dining & Markets', amount: 640, type: 'expense', categoryId: 'cat-food', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-2, 16, now), time: '18:00', notes: 'Food spend' },
    { id: uid(), name: 'Tech & Gadgets', amount: 480, type: 'expense', categoryId: 'cat-shopping', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-2, 20, now), time: '13:45', notes: 'Desk peripherals' },

    { id: uid(), name: 'Monthly Salary', amount: 6600, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(-3, 1, now), time: '09:00', notes: 'Salary' },
    { id: uid(), name: 'Rent & Utilities', amount: 2050, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-3, 3, now), time: '08:00', notes: 'Monthly residence' },
    { id: uid(), name: 'Summer Flight & Stay', amount: 890, type: 'expense', categoryId: 'cat-travel', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-3, 19, now), time: '11:20', notes: 'Coastal trip' },
    { id: uid(), name: 'Dining & Entertainment', amount: 690, type: 'expense', categoryId: 'cat-entertainment', walletId: 'wal-p-cc', paymentMethod: 'SpendX Card', date: monthOffsetDate(-3, 24, now), time: '20:10', notes: 'Concerts & dinners' },

    { id: uid(), name: 'Monthly Salary', amount: 6400, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(-4, 1, now), time: '09:00', notes: 'Salary' },
    { id: uid(), name: 'Rent & Living', amount: 2250, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-4, 4, now), time: '08:00', notes: 'Residence & power' },
    { id: uid(), name: 'Portfolio Allocation', amount: 950, type: 'expense', categoryId: 'cat-invest', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-4, 18, now), time: '10:00', notes: 'ETF deposit' },

    { id: uid(), name: 'Monthly Salary', amount: 6400, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', paymentMethod: 'Direct Deposit', date: monthOffsetDate(-5, 1, now), time: '09:00', notes: 'Salary' },
    { id: uid(), name: 'Rent & Bills', amount: 2150, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', paymentMethod: 'ACH Transfer', date: monthOffsetDate(-5, 4, now), time: '08:00', notes: 'Residence' },
    { id: uid(), name: 'Annual Health Checkup', amount: 420, type: 'expense', categoryId: 'cat-health', walletId: 'wal-p-dc', paymentMethod: 'Debit Card', date: monthOffsetDate(-5, 14, now), time: '11:00', notes: 'Preventive care' },
  ];

  const personalScheduled = [
    { id: uid(), name: 'Penthouse Lease Payment', amount: 1950, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-p-bank', date: isoDateOffset(2, now), time: '09:00', recurrence: 'Monthly', notes: 'Auto-scheduled rent' },
    { id: uid(), name: 'Performance Bonus Tranche', amount: 1800, type: 'income', categoryId: 'cat-other', walletId: 'wal-p-bank', date: isoDateOffset(4, now), time: '10:00', recurrence: 'One-time', notes: 'Expected payout' },
    { id: uid(), name: 'Spotify & Figma Pro', amount: 31, type: 'expense', categoryId: 'cat-subs', walletId: 'wal-p-cc', date: isoDateOffset(6, now), time: '07:00', recurrence: 'Monthly', notes: 'Creator suite' },
  ];

  const personalReminders = [
    { id: uid(), title: 'SpendX Obsidian Card Statement', amount: 1420.5, kind: 'Credit Card Due', dueDate: isoDateOffset(-1, now), dueTime: '17:00', completed: false, notes: 'Auto-pay backup check — Overdue!' },
    { id: uid(), title: 'Monthly Apartment Rent', amount: 1950.0, kind: 'Rent Reminder', dueDate: isoDateOffset(2, now), dueTime: '09:00', completed: false, notes: 'Wire to Skyline Properties' },
    { id: uid(), title: 'Gigabit Fiber & Cloud Suite', amount: 112.0, kind: 'Subscription Renewal', dueDate: isoDateOffset(3, now), dueTime: '12:00', completed: false, notes: 'Monthly renewal' },
    { id: uid(), title: 'Auto Loan Installment', amount: 465.0, kind: 'Loan Payment', dueDate: isoDateOffset(5, now), dueTime: '10:00', completed: false, notes: 'EV financing payment #18' },
    { id: uid(), title: 'ConEd Smart Grid Bill', amount: 148.2, kind: 'Upcoming Bill', dueDate: isoDateOffset(7, now), dueTime: '16:00', completed: false, notes: 'Estimated monthly bill' },
    { id: uid(), title: 'Health Insurance Premium', amount: 240.0, kind: 'Upcoming Bill', dueDate: isoDateOffset(-3, now), dueTime: '08:00', completed: true, notes: 'Paid via Mercury Debit' },
  ];

  const personalGoals = [
    {
      id: uid(),
      name: 'Tokyo & Kyoto Luxury Trip',
      target: 8500,
      saved: 5420,
      deadline: isoDateOffset(140, now),
      color: '#D6AD60',
      icon: 'Plane',
      description: 'Flights, ryokan stays, and dining reserve.',
      history: [
        { id: uid(), type: 'deposit', amount: 3420, date: monthOffsetDate(-2, 10, now), notes: 'Initial transfer' },
        { id: uid(), type: 'deposit', amount: 2000, date: monthOffsetDate(-1, 10, now), notes: 'Monthly contribution' },
      ],
    },
    {
      id: uid(),
      name: '6-Month Emergency Fortress',
      target: 30000,
      saved: 24600,
      deadline: isoDateOffset(240, now),
      color: '#A855F7',
      icon: 'Shield',
      description: 'High-liquidity safety buffer for 6 months of essentials.',
      history: [
        { id: uid(), type: 'deposit', amount: 24600, date: monthOffsetDate(-1, 5, now), notes: 'Treasury reserve' },
      ],
    },
    {
      id: uid(),
      name: 'Studio Mac Pro Upgrade',
      target: 4200,
      saved: 3150,
      deadline: isoDateOffset(65, now),
      color: '#38BDF8',
      icon: 'Laptop',
      description: 'Workstation hardware refresh.',
      history: [
        { id: uid(), type: 'deposit', amount: 3150, date: monthOffsetDate(-1, 18, now), notes: 'Bonus allocation' },
      ],
    },
  ];

  const personalSubscriptions = [
    { id: uid(), name: 'Netflix Ultra HD', amount: 22.99, frequency: 'Monthly', startDate: monthOffsetDate(-6, 12, now), nextRenewalDate: isoDateOffset(4, now), paymentMethod: 'SpendX Card', categoryId: 'cat-subs', walletId: 'wal-p-cc', status: 'Active', lastPostedRenewalDate: null, notes: '4K family streaming' },
    { id: uid(), name: 'Spotify Duo', amount: 14.99, frequency: 'Monthly', startDate: monthOffsetDate(-10, 5, now), nextRenewalDate: isoDateOffset(7, now), paymentMethod: 'Apple Pay', categoryId: 'cat-subs', walletId: 'wal-p-dig', status: 'Active', lastPostedRenewalDate: null, notes: 'Music & podcasts' },
    { id: uid(), name: 'Equinox All-Access', amount: 215.0, frequency: 'Monthly', startDate: monthOffsetDate(-8, 1, now), nextRenewalDate: isoDateOffset(14, now), paymentMethod: 'SpendX Card', categoryId: 'cat-health', walletId: 'wal-p-cc', status: 'Active', lastPostedRenewalDate: todayStr, notes: 'Club fitness membership' },
    { id: uid(), name: 'Amazon Prime Annual', amount: 139.0, frequency: 'Yearly', startDate: monthOffsetDate(-4, 18, now), nextRenewalDate: isoDateOffset(95, now), paymentMethod: 'SpendX Card', categoryId: 'cat-subs', walletId: 'wal-p-cc', status: 'Active', lastPostedRenewalDate: null, notes: 'Annual shipping + Prime Video' },
    { id: uid(), name: 'Adobe Creative Cloud', amount: 59.99, frequency: 'Monthly', startDate: monthOffsetDate(-5, 22, now), nextRenewalDate: isoDateOffset(2, now), paymentMethod: 'SpendX Card', categoryId: 'cat-subs', walletId: 'wal-p-cc', status: 'Active', lastPostedRenewalDate: null, notes: 'Design suite' },
    { id: uid(), name: 'Disney+ Bundle', amount: 19.99, frequency: 'Monthly', startDate: monthOffsetDate(-9, 10, now), nextRenewalDate: isoDateOffset(-5, now), paymentMethod: 'SpendX Card', categoryId: 'cat-subs', walletId: 'wal-p-cc', status: 'Cancelled', lastPostedRenewalDate: null, notes: 'Paused until next season' },
  ];

  const personalEnvelopes = [
    { id: uid(), name: 'Food & Dining', categoryId: 'cat-food', allocated: 650, color: '#D6AD60', icon: 'Utensils', notes: 'Groceries, coffee & dining' },
    { id: uid(), name: 'Shopping & Gear', categoryId: 'cat-shopping', allocated: 550, color: '#A855F7', icon: 'ShoppingBag', notes: 'Apparel & electronics' },
    { id: uid(), name: 'Transport & Rides', categoryId: 'cat-transport', allocated: 300, color: '#38BDF8', icon: 'Car', notes: 'Rideshare, transit & fuel' },
    { id: uid(), name: 'Entertainment', categoryId: 'cat-entertainment', allocated: 240, color: '#F472B6', icon: 'Film', notes: 'Cinema, events & concerts' },
    { id: uid(), name: 'Health & Wellness', categoryId: 'cat-health', allocated: 250, color: '#34D399', icon: 'HeartPulse', notes: 'Gym & wellness' },
  ];

  const personalSplitGroups = [
    {
      id: uid(),
      name: 'Alpine Ski Weekend',
      type: 'Trips',
      icon: 'Plane',
      description: 'Chalet, lift passes & group dinners',
      members: [
        { id: 'm-self', name: 'You', isSelf: true },
        { id: 'm-liam', name: 'Liam', isSelf: false },
        { id: 'm-maya', name: 'Maya', isSelf: false },
        { id: 'm-noah', name: 'Noah', isSelf: false },
      ],
      expenses: [
        {
          id: uid(),
          title: 'Mountain Chalet Booking',
          amount: 1200,
          paidById: 'm-self',
          date: threeDaysStr,
          categoryId: 'cat-travel',
          description: '2-night stay split evenly',
          splitMode: 'equal',
          splits: [
            { memberId: 'm-self', amount: 300, value: 25 },
            { memberId: 'm-liam', amount: 300, value: 25 },
            { memberId: 'm-maya', amount: 300, value: 25 },
            { memberId: 'm-noah', amount: 300, value: 25 },
          ],
        },
        {
          id: uid(),
          title: 'Aprés-Ski Tasting Dinner',
          amount: 320,
          paidById: 'm-maya',
          date: yestStr,
          categoryId: 'cat-food',
          description: 'Group dinner',
          splitMode: 'equal',
          splits: [
            { memberId: 'm-self', amount: 80, value: 25 },
            { memberId: 'm-liam', amount: 80, value: 25 },
            { memberId: 'm-maya', amount: 80, value: 25 },
            { memberId: 'm-noah', amount: 80, value: 25 },
          ],
        },
      ],
      settlements: [
        { id: uid(), fromId: 'm-noah', toId: 'm-self', amount: 150, date: todayStr, notes: 'Partial chalet share' },
      ],
    },
    {
      id: uid(),
      name: 'SoHo Loft Utilities',
      type: 'Roommates',
      icon: 'Home',
      description: 'Shared fiber, electricity & household supplies',
      members: [
        { id: 'm-self-2', name: 'You', isSelf: true },
        { id: 'm-elena', name: 'Elena', isSelf: false },
      ],
      expenses: [
        {
          id: uid(),
          title: 'Gigabit Fiber & ConEd',
          amount: 180,
          paidById: 'm-elena',
          date: fourDaysStr,
          categoryId: 'cat-bills',
          description: '50/50 monthly utilities',
          splitMode: 'equal',
          splits: [
            { memberId: 'm-self-2', amount: 90, value: 50 },
            { memberId: 'm-elena', amount: 90, value: 50 },
          ],
        },
      ],
      settlements: [],
    },
  ];

  // Secondary Workspaces so Workspace Switcher transforms everything meaningfully
  const businessTransactions = [
    { id: uid(), name: 'Enterprise SaaS Retainer — Acme', amount: 12400, type: 'income', categoryId: 'cat-other', walletId: 'wal-b-bank', paymentMethod: 'ACH Wire', date: monthOffsetDate(0, 2, now), time: '10:00', notes: 'Monthly platform license' },
    { id: uid(), name: 'Cloud GPU & AWS Cluster', amount: 1840, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-b-cc', paymentMethod: 'Corporate Card', date: twoDaysStr, time: '04:00', notes: 'Production infra' },
    { id: uid(), name: 'Team Offsite Dinner', amount: 640, type: 'expense', categoryId: 'cat-food', walletId: 'wal-b-cc', paymentMethod: 'Corporate Card', date: yestStr, time: '20:00', notes: 'Q4 product sprint celebration' },
    { id: uid(), name: 'Linear, Vercel & Datadog', amount: 420, type: 'expense', categoryId: 'cat-subs', walletId: 'wal-b-cc', paymentMethod: 'Corporate Card', date: fourDaysStr, time: '09:00', notes: 'DevOps stack' },
    { id: uid(), name: 'Enterprise Annual Contract', amount: 11200, type: 'income', categoryId: 'cat-other', walletId: 'wal-b-bank', paymentMethod: 'Wire', date: monthOffsetDate(-1, 5, now), time: '11:30', notes: 'Renewal' },
    { id: uid(), name: 'AWS & Cloud Hosting', amount: 1720, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-b-cc', paymentMethod: 'Corporate Card', date: monthOffsetDate(-1, 14, now), time: '06:00', notes: 'Infra' },
  ];

  const freelanceTransactions = [
    { id: uid(), name: 'Fintech Design System Milestone', amount: 4200, type: 'income', categoryId: 'cat-other', walletId: 'wal-f-bank', paymentMethod: 'Stripe Payout', date: threeDaysStr, time: '14:00', notes: 'Phase 2 UI Kit' },
    { id: uid(), name: 'Figma Org & Adobe CC', amount: 98, type: 'expense', categoryId: 'cat-subs', walletId: 'wal-f-dig', paymentMethod: 'Digital Wallet', date: yestStr, time: '09:15', notes: 'Design tools' },
    { id: uid(), name: 'Coworking Studio Pass', amount: 320, type: 'expense', categoryId: 'cat-bills', walletId: 'wal-f-bank', paymentMethod: 'Debit Card', date: fiveDaysStr, time: '10:00', notes: 'WeWork All Access' },
  ];

  const travelTransactions = [
    { id: uid(), name: 'Travel Fund Top-Up', amount: 3600, type: 'income', categoryId: 'cat-travel', walletId: 'wal-t-bank', paymentMethod: 'Internal Transfer', date: fiveDaysStr, time: '12:00', notes: 'Europe winter budget' },
    { id: uid(), name: 'Swiss Air Business Upgrade', amount: 980, type: 'expense', categoryId: 'cat-travel', walletId: 'wal-t-cc', paymentMethod: 'SpendX Card', date: twoDaysStr, time: '16:20', notes: 'ZRH roundtrip' },
    { id: uid(), name: 'Zurich Boutique Stay', amount: 740, type: 'expense', categoryId: 'cat-travel', walletId: 'wal-t-cc', paymentMethod: 'SpendX Card', date: todayStr, time: '11:00', notes: '3 nights deposit' },
  ];

  return {
    isDemo: true,
    theme: 'dark',
    currency: 'USD',
    activeWorkspaceId: 'ws-personal',
    profile: {
      name: 'Aria Vance',
      email: 'aria.vance@spendx.io',
      role: 'Obsidian Tier Member',
      monthlySavingsTarget: 2400,
    },
    workspaces: [
      {
        id: 'ws-personal',
        name: 'Personal',
        type: 'Personal',
        icon: 'User',
        accent: '#A855F7',
        monthlyBudget: 4800,
        card: {
          holder: 'ARIA VANCE',
          maskedNumber: '•••• •••• •••• 7741',
          expiry: '11/29',
          cvvPlaceholder: '•••',
          tier: 'SpendX Obsidian Metal',
          limit: 25000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
        wallets: personalWallets,
        transactions: personalTransactions,
        scheduledTransactions: personalScheduled,
        reminders: personalReminders,
        savingsGoals: personalGoals,
        subscriptions: personalSubscriptions,
        envelopes: personalEnvelopes,
        receipts: [],
        splitGroups: personalSplitGroups,
        dismissedAnomalies: [],
      },
      {
        id: 'ws-business',
        name: 'Business',
        type: 'Business',
        icon: 'Briefcase',
        accent: '#D6AD60',
        monthlyBudget: 8500,
        card: {
          holder: 'SPENDX LABS LLC',
          maskedNumber: '•••• •••• •••• 3098',
          expiry: '08/30',
          cvvPlaceholder: '•••',
          tier: 'SpendX Corporate Founders',
          limit: 75000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, budget: Math.round(c.budget * 1.8) })),
        wallets: [
          { id: 'wal-b-bank', name: 'Mercury Business Ops', type: 'Bank Account', balance: 64200.0, color: '#D6AD60', institution: 'Mercury' },
          { id: 'wal-b-cc', name: 'SpendX Corporate Platinum', type: 'Credit Card', balance: 2900.0, color: '#7029D9', institution: 'SpendX Corp' },
        ],
        transactions: businessTransactions,
        scheduledTransactions: [
          { id: uid(), name: 'Payroll Batch Run', amount: 4800, type: 'expense', categoryId: 'cat-other', walletId: 'wal-b-bank', date: isoDateOffset(3, now), time: '09:00', recurrence: 'Monthly', notes: 'Contractor payouts' },
        ],
        reminders: [
          { id: uid(), title: 'Quarterly Delaware Tax Filing', amount: 2100, kind: 'Upcoming Bill', dueDate: isoDateOffset(5, now), dueTime: '17:00', completed: false, notes: 'CPA review ready' },
        ],
        savingsGoals: [
          { id: uid(), name: '12-Month Runway Reserve', target: 100000, saved: 64200, deadline: isoDateOffset(180, now), color: '#D6AD60', icon: 'Shield', description: 'Operating runway', history: [] },
        ],
        subscriptions: [
          { id: uid(), name: 'AWS & Vercel Pro', amount: 420, frequency: 'Monthly', startDate: monthOffsetDate(-4, 1, now), nextRenewalDate: isoDateOffset(6, now), paymentMethod: 'Corporate Card', categoryId: 'cat-subs', walletId: 'wal-b-cc', status: 'Active', lastPostedRenewalDate: null, notes: 'Production cloud' },
        ],
        envelopes: [
          { id: uid(), name: 'Cloud & Infra', categoryId: 'cat-bills', allocated: 2500, color: '#D6AD60', icon: 'Zap', notes: 'Servers & hosting' },
        ],
        receipts: [],
        splitGroups: [],
        dismissedAnomalies: [],
      },
      {
        id: 'ws-freelance',
        name: 'Freelance',
        type: 'Freelance',
        icon: 'Laptop',
        accent: '#38BDF8',
        monthlyBudget: 2500,
        card: {
          holder: 'ARIA VANCE STUDIO',
          maskedNumber: '•••• •••• •••• 5510',
          expiry: '04/28',
          cvvPlaceholder: '•••',
          tier: 'SpendX Creator Card',
          limit: 12000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, budget: Math.round(c.budget * 0.7) })),
        wallets: [
          { id: 'wal-f-bank', name: 'Studio Checking', type: 'Bank Account', balance: 9420.0, color: '#38BDF8', institution: 'Wise Business' },
          { id: 'wal-f-dig', name: 'Stripe Express Balance', type: 'Digital Wallet', balance: 1850.0, color: '#A855F7', institution: 'Stripe' },
        ],
        transactions: freelanceTransactions,
        scheduledTransactions: [],
        reminders: [
          { id: uid(), title: 'Send Client Invoice #408', amount: 3200, kind: 'Custom Reminder', dueDate: isoDateOffset(1, now), dueTime: '11:00', completed: false, notes: 'Milestone 3 delivery' },
        ],
        savingsGoals: [
          { id: uid(), name: 'Tax Reserve Vault', target: 12000, saved: 7800, deadline: isoDateOffset(90, now), color: '#A855F7', icon: 'Shield', description: 'Quarterly tax set-aside', history: [] },
        ],
        subscriptions: [],
        envelopes: [],
        receipts: [],
        splitGroups: [],
        dismissedAnomalies: [],
      },
      {
        id: 'ws-travel',
        name: 'Travel',
        type: 'Travel',
        icon: 'Plane',
        accent: '#F4D58D',
        monthlyBudget: 3500,
        card: {
          holder: 'ARIA VANCE',
          maskedNumber: '•••• •••• •••• 9104',
          expiry: '12/29',
          cvvPlaceholder: '•••',
          tier: 'SpendX Global FX Zero',
          limit: 18000,
        },
        categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
        wallets: [
          { id: 'wal-t-bank', name: 'Multi-Currency Travel Vault', type: 'Savings Account', balance: 5280.0, color: '#F4D58D', institution: 'Revolut Metal' },
          { id: 'wal-t-cc', name: 'SpendX Global Miles', type: 'Credit Card', balance: 1720.0, color: '#7029D9', institution: 'SpendX FX' },
        ],
        transactions: travelTransactions,
        scheduledTransactions: [],
        reminders: [
          { id: uid(), title: 'Confirm Rail Pass Booking', amount: 290, kind: 'Upcoming Bill', dueDate: isoDateOffset(4, now), dueTime: '15:00', completed: false, notes: 'Swiss Travel Pass' },
        ],
        savingsGoals: [
          { id: uid(), name: 'Alpine Winter Expedition', target: 6000, saved: 5280, deadline: isoDateOffset(45, now), color: '#D6AD60', icon: 'Plane', description: 'Ski trip budget', history: [] },
        ],
        subscriptions: [],
        envelopes: [],
        receipts: [],
        splitGroups: [],
        dismissedAnomalies: [],
      },
    ],
  };
}
