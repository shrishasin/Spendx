export const CURRENCY_CONFIG = {
  USD: { symbol: '$', locale: 'en-US', rate: 1, name: 'US Dollar' },
  EUR: { symbol: '€', locale: 'de-DE', rate: 0.92, name: 'Euro' },
  GBP: { symbol: '£', locale: 'en-GB', rate: 0.79, name: 'British Pound' },
  INR: { symbol: '₹', locale: 'en-IN', rate: 84.5, name: 'Indian Rupee' },
  JPY: { symbol: '¥', locale: 'ja-JP', rate: 152, name: 'Japanese Yen' },
  CAD: { symbol: 'C$', locale: 'en-CA', rate: 1.39, name: 'Canadian Dollar' },
  AUD: { symbol: 'A$', locale: 'en-AU', rate: 1.53, name: 'Australian Dollar' },
  AED: { symbol: 'AED ', locale: 'en-AE', rate: 3.67, name: 'UAE Dirham' },
  SGD: { symbol: 'S$', locale: 'en-SG', rate: 1.34, name: 'Singapore Dollar' },
};

export function getExchangeRate(fromCurrency = 'USD', toCurrency = 'USD') {
  if (fromCurrency === toCurrency) return 1;
  const fromRate = CURRENCY_CONFIG[fromCurrency]?.rate || 1;
  const toRate = CURRENCY_CONFIG[toCurrency]?.rate || 1;
  return Number((toRate / fromRate).toFixed(6));
}

export function convertAmount(amount, fromCurrency = 'USD', toCurrency = 'USD', customRate = null) {
  const num = Number(amount) || 0;
  if (fromCurrency === toCurrency && !customRate) return Number(num.toFixed(2));
  const rate = customRate && Number(customRate) > 0 ? Number(customRate) : getExchangeRate(fromCurrency, toCurrency);
  return Number((num * rate).toFixed(2));
}

export function convertStateCurrency(state, fromCurrency, toCurrency) {
  if (!state || fromCurrency === toCurrency) {
    return { ...state, currency: toCurrency };
  }
  const rate = getExchangeRate(fromCurrency, toCurrency);
  const scale = (val) => Number(((Number(val) || 0) * rate).toFixed(2));

  return {
    ...state,
    currency: toCurrency,
    profile: {
      ...state.profile,
      monthlySavingsTarget: scale(state.profile?.monthlySavingsTarget),
    },
    workspaces: (state.workspaces || []).map((ws) => ({
      ...ws,
      monthlyBudget: scale(ws.monthlyBudget),
      card: ws.card ? { ...ws.card, limit: scale(ws.card.limit) } : ws.card,
      categories: (ws.categories || []).map((c) => ({ ...c, budget: scale(c.budget) })),
      wallets: (ws.wallets || []).map((w) => ({ ...w, balance: scale(w.balance) })),
      transactions: (ws.transactions || []).map((t) => ({ ...t, amount: scale(t.amount) })),
      scheduledTransactions: (ws.scheduledTransactions || []).map((s) => ({ ...s, amount: scale(s.amount) })),
      reminders: (ws.reminders || []).map((r) => ({ ...r, amount: scale(r.amount) })),
      savingsGoals: (ws.savingsGoals || []).map((g) => ({
        ...g,
        target: scale(g.target),
        saved: scale(g.saved),
      })),
    })),
  };
}

export function formatMoney(amount, currency = 'USD', opts = {}) {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.USD;
  const value = Number(amount) || 0;
  const abs = Math.abs(value);
  const maxDigits = currency === 'JPY' ? 0 : opts.compact ? 1 : 2;
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: opts.compact || currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: maxDigits,
    notation: opts.compact && abs >= 10000 ? 'compact' : 'standard',
  }).format(abs);
  const sign = value < 0 ? '-' : opts.showPlus && value > 0 ? '+' : '';
  return `${sign}${cfg.symbol}${formatted}`;
}

export function toLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(dateStr) {
  if (!dateStr) return new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getDateRangeBounds(rangeKey, customStart, customEnd, now = new Date()) {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (rangeKey === 'today') {
    // start is today 00:00
  } else if (rangeKey === 'week') {
    const day = now.getDay(); // 0=Sun..6=Sat
    const diffToMon = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diffToMon);
  } else if (rangeKey === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else if (rangeKey === 'year') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  } else if (rangeKey === 'custom') {
    if (customStart) {
      start = parseIsoDate(customStart);
      start.setHours(0, 0, 0, 0);
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    }
    if (customEnd) {
      const ce = parseIsoDate(customEnd);
      ce.setHours(23, 59, 59, 999);
      return { start, end: ce };
    }
  }
  return { start, end };
}

export function filterTransactionsByRange(transactions = [], rangeKey, customStart, customEnd) {
  const { start, end } = getDateRangeBounds(rangeKey, customStart, customEnd);
  return transactions.filter((tx) => {
    const d = parseIsoDate(tx.date);
    return d >= start && d <= end;
  });
}

export function computeNetWalletBalance(wallets = []) {
  return wallets.reduce((acc, w) => {
    const bal = Number(w.balance) || 0;
    return w.type === 'Credit Card' ? acc - bal : acc + bal;
  }, 0);
}

export function computeDashboardMetrics(workspace, rangeKey, customStart, customEnd) {
  const transactions = workspace?.transactions || [];
  const wallets = workspace?.wallets || [];
  const reminders = workspace?.reminders || [];
  const filtered = filterTransactionsByRange(transactions, rangeKey, customStart, customEnd);

  const totalIncome = filtered
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalExpenses = filtered
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const savings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;

  const baseMonthlyBudget = Number(workspace?.monthlyBudget || 0);
  // Scale budget display cleanly for non-month windows while keeping monthly budget intact
  let periodBudget = baseMonthlyBudget;
  if (rangeKey === 'today') periodBudget = baseMonthlyBudget / 30;
  else if (rangeKey === 'week') periodBudget = (baseMonthlyBudget / 30) * 7;
  else if (rangeKey === 'year') periodBudget = baseMonthlyBudget * 12;
  else if (rangeKey === 'custom' && customStart && customEnd) {
    const days = Math.max(
      1,
      Math.round((parseIsoDate(customEnd) - parseIsoDate(customStart)) / (1000 * 60 * 60 * 24)) + 1
    );
    periodBudget = (baseMonthlyBudget / 30) * days;
  }

  const remainingBudget = periodBudget - totalExpenses;
  const budgetUtilization = periodBudget > 0 ? (totalExpenses / periodBudget) * 100 : 0;
  const totalBalance = computeNetWalletBalance(wallets);

  // Financial Health Indicator (0..100 derived from savingsRate, budget adherence, overdue reminders)
  const nowStr = toLocalDateKey(new Date());
  const overdueCount = reminders.filter((r) => !r.completed && r.dueDate < nowStr).length;

  let healthScore = 62;
  if (totalIncome > 0) {
    healthScore += Math.min(25, Math.max(-20, savingsRate * 0.6));
  }
  if (periodBudget > 0) {
    healthScore += budgetUtilization <= 80 ? 15 : budgetUtilization <= 100 ? 6 : -18;
  }
  healthScore -= overdueCount * 6;
  if (totalBalance > 0) healthScore += 4;
  healthScore = Math.max(12, Math.min(99, Math.round(healthScore)));

  let healthStatus = 'Balanced';
  let healthColor = '#D6AD60';
  if (healthScore >= 82) {
    healthStatus = 'Optimal';
    healthColor = '#34D399';
  } else if (healthScore >= 65) {
    healthStatus = 'Strong';
    healthColor = '#A855F7';
  } else if (healthScore < 48) {
    healthStatus = 'At Risk';
    healthColor = '#FB7185';
  }

  return {
    totalBalance,
    totalIncome,
    totalExpenses,
    savings,
    savingsRate,
    monthlyBudget: baseMonthlyBudget,
    periodBudget,
    remainingBudget,
    budgetUtilization,
    healthScore,
    healthStatus,
    healthColor,
    filteredTransactions: filtered,
  };
}

export function buildWeeklySpendingSeries(transactions = [], referenceDate = new Date()) {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const curr = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const day = curr.getDay();
  const diffToMon = day === 0 ? 6 : day - 1;
  const monday = new Date(curr);
  monday.setDate(curr.getDate() - diffToMon);

  return dayNames.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = toLocalDateKey(d);
    const dayTx = transactions.filter((t) => t.date === dateKey && t.type === 'expense');
    const amount = dayTx.reduce((s, t) => s + Number(t.amount || 0), 0);
    return {
      day: label,
      date: dateKey,
      amount: Number(amount.toFixed(2)),
      transactions: dayTx,
    };
  });
}

export function buildMonthlySeries(transactions = [], categoryFilter = 'all', yearFilter = null) {
  const now = new Date();
  const targetYear = yearFilter || now.getFullYear();
  const months = [];
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (yearFilter) {
    for (let m = 0; m < 12; m++) {
      months.push({ year: targetYear, month: m, label: monthLabels[m] });
    }
  } else {
    for (let offset = -5; offset <= 0; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      months.push({ year: d.getFullYear(), month: d.getMonth(), label: `${monthLabels[d.getMonth()]}` });
    }
  }

  let runningSavings = 0;
  return months.map(({ year, month, label }) => {
    const monthTx = transactions.filter((t) => {
      const d = parseIsoDate(t.date);
      const matchMonth = d.getFullYear() === year && d.getMonth() === month;
      const matchCat = categoryFilter === 'all' || t.categoryId === categoryFilter;
      return matchMonth && matchCat;
    });
    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const net = income - expense;
    runningSavings += net;
    return {
      label,
      year,
      month,
      income: Number(income.toFixed(2)),
      expense: Number(expense.toFixed(2)),
      net: Number(net.toFixed(2)),
      cumulativeSavings: Number(runningSavings.toFixed(2)),
      transactions: monthTx,
    };
  });
}

export function buildCategoryBreakdown(workspace, filteredTransactions) {
  const categories = workspace?.categories || [];
  const expenses = filteredTransactions.filter((t) => t.type === 'expense');
  const totalExp = expenses.reduce((s, t) => s + Number(t.amount || 0), 0);

  return categories
    .map((cat) => {
      const catTx = expenses.filter((t) => t.categoryId === cat.id);
      const spent = catTx.reduce((s, t) => s + Number(t.amount || 0), 0);
      const share = totalExp > 0 ? (spent / totalExp) * 100 : 0;
      const budgetPct = cat.budget > 0 ? (spent / cat.budget) * 100 : 0;
      return {
        ...cat,
        spent: Number(spent.toFixed(2)),
        share: Number(share.toFixed(1)),
        budgetPct: Number(budgetPct.toFixed(1)),
        count: catTx.length,
        transactions: catTx,
      };
    })
    .sort((a, b) => b.spent - a.spent);
}

export function buildMonthComparison(transactions = [], categoryFilter = 'all') {
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth();
  const prevDate = new Date(curY, curM - 1, 1);
  const prevY = prevDate.getFullYear();
  const prevM = prevDate.getMonth();

  const calc = (y, m) => {
    const txs = transactions.filter((t) => {
      const d = parseIsoDate(t.date);
      return d.getFullYear() === y && d.getMonth() === m && (categoryFilter === 'all' || t.categoryId === categoryFilter);
    });
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    return { income, expense, savings: income - expense };
  };

  const current = calc(curY, curM);
  const previous = calc(prevY, prevM);
  const pct = (c, p) => (p === 0 ? (c > 0 ? 100 : 0) : ((c - p) / Math.abs(p)) * 100);

  return {
    current,
    previous,
    incomeDelta: pct(current.income, previous.income),
    expenseDelta: pct(current.expense, previous.expense),
    savingsDelta: pct(current.savings, previous.savings),
  };
}

export function exportTransactionsCsv(transactions = [], categories = [], wallets = [], baseCurrency = 'USD') {
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const walMap = Object.fromEntries(wallets.map((w) => [w.id, w.name]));
  const headers = [
    'Date',
    'Time',
    'Name',
    'Type',
    `Amount (${baseCurrency})`,
    'Original Amount',
    'Original Currency',
    'Exchange Rate',
    'Category',
    'Wallet',
    'Payment Method',
    'Notes',
  ];
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = transactions.map((t) =>
    [
      t.date,
      t.time || '',
      t.name,
      t.type,
      t.amount,
      t.originalAmount ?? t.amount,
      t.originalCurrency || baseCurrency,
      t.exchangeRate ?? 1,
      catMap[t.categoryId] || 'Other',
      walMap[t.walletId] || 'Primary',
      t.paymentMethod || '',
      t.notes || '',
    ]
      .map(escape)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `spendx-transactions-${toLocalDateKey(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================
// ADVANCED FEATURE COMPUTATION ENGINES
// ============================================================

export function getSubscriptionMonthlyAmount(sub) {
  const amt = Number(sub?.amount || 0);
  if (sub?.frequency === 'Weekly') return amt * 4.333;
  if (sub?.frequency === 'Quarterly') return amt / 3;
  if (sub?.frequency === 'Yearly') return amt / 12;
  return amt;
}

export function computeSubscriptionMetrics(subscriptions = []) {
  const active = subscriptions.filter((s) => s.status === 'Active');
  const cancelled = subscriptions.filter((s) => s.status !== 'Active');
  const monthlyTotal = active.reduce((sum, s) => sum + getSubscriptionMonthlyAmount(s), 0);
  const annualTotal = monthlyTotal * 12;

  const todayKey = toLocalDateKey(new Date());
  const in14Days = new Date();
  in14Days.setDate(in14Days.getDate() + 14);
  const soonKey = toLocalDateKey(in14Days);

  const upcomingRenewals = [...active]
    .filter((s) => s.nextRenewalDate && s.nextRenewalDate <= soonKey)
    .sort((a, b) => a.nextRenewalDate.localeCompare(b.nextRenewalDate));

  const sortedActive = [...active].sort(
    (a, b) => getSubscriptionMonthlyAmount(b) - getSubscriptionMonthlyAmount(a)
  );

  return {
    activeCount: active.length,
    cancelledCount: cancelled.length,
    monthlyTotal: Number(monthlyTotal.toFixed(2)),
    annualTotal: Number(annualTotal.toFixed(2)),
    upcomingRenewals,
    dueNowCount: active.filter((s) => s.nextRenewalDate && s.nextRenewalDate <= todayKey && s.lastPostedRenewalDate !== s.nextRenewalDate).length,
    topSubscription: sortedActive[0] || null,
  };
}

export function computeEnvelopeMetrics(workspace) {
  const envelopes = workspace?.envelopes || [];
  const transactions = workspace?.transactions || [];
  const ym = toLocalDateKey(new Date()).slice(0, 7);

  return envelopes.map((env) => {
    const spent = transactions
      .filter(
        (t) =>
          t.type === 'expense' &&
          t.date.startsWith(ym) &&
          (t.envelopeId ? t.envelopeId === env.id : t.categoryId === env.categoryId)
      )
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const allocated = Number(env.allocated || 0);
    const remaining = allocated - spent;
    const pct = allocated > 0 ? (spent / allocated) * 100 : 0;
    const alertLevel = pct >= 100 ? '100' : pct >= 90 ? '90' : pct >= 80 ? '80' : 'ok';
    return {
      ...env,
      spent: Number(spent.toFixed(2)),
      remaining: Number(remaining.toFixed(2)),
      pct: Number(pct.toFixed(1)),
      alertLevel,
    };
  });
}

export function computeSafeToSpend(workspace, profile = {}) {
  const wallets = workspace?.wallets || [];
  const reminders = workspace?.reminders || [];
  const subscriptions = workspace?.subscriptions || [];
  const envelopes = computeEnvelopeMetrics(workspace);

  const availableBalance = computeNetWalletBalance(wallets);

  const now = new Date();
  const in30Days = new Date(now);
  in30Days.setDate(in30Days.getDate() + 30);
  const windowEndKey = toLocalDateKey(in30Days);

  // Upcoming unpaid reminders in next 30 days (including overdue unpaid)
  const upcomingRemindersTotal = reminders
    .filter((r) => !r.completed && r.dueDate && r.dueDate <= windowEndKey)
    .reduce((s, r) => s + Number(r.amount || 0), 0);

  // Active subscriptions renewing within 30 days not already posted for this renewal date
  const upcomingSubsTotal = subscriptions
    .filter(
      (sub) =>
        sub.status === 'Active' &&
        sub.nextRenewalDate &&
        sub.nextRenewalDate <= windowEndKey &&
        sub.lastPostedRenewalDate !== sub.nextRenewalDate
    )
    .reduce((s, sub) => s + Number(sub.amount || 0), 0);

  const upcomingBills = Number((upcomingRemindersTotal + upcomingSubsTotal).toFixed(2));

  // Reserved savings = explicit monthly savings reserve target (or workspace reserve override)
  const reservedSavings = Number(
    workspace?.reservedSavingsOverride ?? profile?.monthlySavingsTarget ?? 0
  );

  // Required budget commitments = remaining positive allocation in essential Bills/Utilities or explicit committed envelopes
  const billsCommitment = envelopes
    .filter((e) => e.categoryId === 'cat-bills' && e.remaining > 0)
    .reduce((s, e) => s + e.remaining, 0);
  const requiredCommitments = Number(billsCommitment.toFixed(2));

  const safeToSpend = Number(
    (availableBalance - upcomingBills - reservedSavings - requiredCommitments).toFixed(2)
  );

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeftInMonth = Math.max(1, daysInMonth - now.getDate() + 1);
  const positiveSafe = Math.max(0, safeToSpend);
  const dailyLimit = Number((positiveSafe / daysLeftInMonth).toFixed(2));
  const weeklyLimit = Number(Math.min(positiveSafe, dailyLimit * Math.min(7, daysLeftInMonth)).toFixed(2));
  const safePct = availableBalance > 0 ? Math.max(0, Math.min(100, (positiveSafe / availableBalance) * 100)) : 0;

  return {
    availableBalance: Number(availableBalance.toFixed(2)),
    upcomingBills,
    reservedSavings: Number(reservedSavings.toFixed(2)),
    requiredCommitments,
    safeToSpend,
    dailyLimit,
    weeklyLimit,
    daysLeftInMonth,
    safePct: Number(safePct.toFixed(1)),
  };
}

export function detectSpendingAnomalies(workspace) {
  const transactions = workspace?.transactions || [];
  const categories = workspace?.categories || [];
  const dismissed = new Set(workspace?.dismissedAnomalies || []);
  const expenses = transactions.filter((t) => t.type === 'expense');

  if (expenses.length < 3) return [];

  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const alerts = [];

  // Group expenses by category -> month -> total
  const catMonthTotals = {};
  const catHistoricalTx = {};
  const monthTotals = {};
  const dayTotals = {};

  expenses.forEach((tx) => {
    const ym = tx.date?.slice(0, 7);
    if (!ym) return;
    const amt = Number(tx.amount || 0);
    monthTotals[ym] = (monthTotals[ym] || 0) + amt;

    if (!catMonthTotals[tx.categoryId]) catMonthTotals[tx.categoryId] = {};
    catMonthTotals[tx.categoryId][ym] = (catMonthTotals[tx.categoryId][ym] || 0) + amt;

    if (ym !== curYM) {
      if (!catHistoricalTx[tx.categoryId]) catHistoricalTx[tx.categoryId] = [];
      catHistoricalTx[tx.categoryId].push(amt);
      dayTotals[tx.date] = (dayTotals[tx.date] || 0) + amt;
    }
  });

  // 1. Category-specific monthly elevation vs historical monthly average
  Object.entries(catMonthTotals).forEach(([catId, ymMap]) => {
    const curAmt = ymMap[curYM] || 0;
    const pastEntries = Object.entries(ymMap)
      .filter(([ym]) => ym !== curYM)
      .map(([, val]) => val);
    if (curAmt <= 0 || pastEntries.length < 1) return;

    const avg = pastEntries.reduce((s, v) => s + v, 0) / pastEntries.length;
    if (avg <= 0) return;
    const pctIncrease = ((curAmt - avg) / avg) * 100;

    if (pctIncrease >= 35) {
      const cat = catMap[catId];
      const id = `anom-cat-${catId}-${curYM}`;
      alerts.push({
        id,
        severity: pctIncrease >= 75 ? 'High Priority' : 'Warning',
        title: `${cat?.name || 'Category'} spending is ${pctIncrease.toFixed(0)}% above usual`,
        categoryId: catId,
        categoryName: cat?.name || 'Category',
        currentAmount: Number(curAmt.toFixed(2)),
        baselineAmount: Number(avg.toFixed(2)),
        reason: `Current month spend (${curAmt.toFixed(2)}) compared against your ${pastEntries.length}-month historical average (${avg.toFixed(2)}).`,
        recommendation: `Review recent ${cat?.name || 'category'} purchases or tighten your digital envelope limit for the rest of the month.`,
        dismissed: dismissed.has(id),
      });
    }
  });

  // 2. Single-transaction spike vs historical category transactions
  const curExpenses = expenses.filter((t) => t.date?.startsWith(curYM));
  curExpenses.forEach((tx) => {
    const hist = catHistoricalTx[tx.categoryId] || [];
    const cat = catMap[tx.categoryId];
    const amt = Number(tx.amount || 0);
    if (hist.length >= 2) {
      const avgTx = hist.reduce((s, v) => s + v, 0) / hist.length;
      if (avgTx > 0 && amt >= avgTx * 1.9 && amt > 20) {
        const id = `anom-tx-${tx.id}`;
        alerts.push({
          id,
          severity: amt >= avgTx * 2.8 ? 'High Priority' : 'Warning',
          title: `Unusually large ${cat?.name || 'expense'}: ${tx.name}`,
          transactionId: tx.id,
          categoryId: tx.categoryId,
          categoryName: cat?.name || 'Category',
          currentAmount: amt,
          baselineAmount: Number(avgTx.toFixed(2)),
          reason: `This transaction (${amt.toFixed(2)} on ${tx.date}) is ${(amt / avgTx).toFixed(1)}× higher than your typical ${cat?.name || ''} expense (${avgTx.toFixed(2)}).`,
          recommendation: 'Confirm this was an intentional one-off purchase and adjust upcoming discretionary limits if needed.',
          dismissed: dismissed.has(id),
        });
      }
    }
  });

  // 3. Daily spike check in current month
  const pastDayValues = Object.values(dayTotals);
  if (pastDayValues.length >= 3) {
    const avgDaily = pastDayValues.reduce((s, v) => s + v, 0) / pastDayValues.length;
    const curDayTotals = {};
    curExpenses.forEach((tx) => {
      curDayTotals[tx.date] = (curDayTotals[tx.date] || 0) + Number(tx.amount || 0);
    });
    Object.entries(curDayTotals).forEach(([dateKey, daySum]) => {
      if (avgDaily > 0 && daySum >= avgDaily * 2.2) {
        const id = `anom-day-${dateKey}`;
        alerts.push({
          id,
          severity: 'Informational',
          title: `High daily spending spike on ${dateKey}`,
          date: dateKey,
          currentAmount: Number(daySum.toFixed(2)),
          baselineAmount: Number(avgDaily.toFixed(2)),
          reason: `Total outflow on ${dateKey} (${daySum.toFixed(2)}) exceeded your typical active-day average (${avgDaily.toFixed(2)}).`,
          recommendation: 'Space out non-essential purchases over the next few days to stay aligned with your Safe-to-Spend pace.',
          dismissed: dismissed.has(id),
        });
      }
    });
  }

  // 4. Overall monthly trend pace
  const pastMonths = Object.entries(monthTotals)
    .filter(([ym]) => ym !== curYM)
    .map(([, v]) => v);
  const curMonthTotal = monthTotals[curYM] || 0;
  if (pastMonths.length >= 2 && curMonthTotal > 0) {
    const avgMonth = pastMonths.reduce((s, v) => s + v, 0) / pastMonths.length;
    if (avgMonth > 0 && curMonthTotal > avgMonth * 1.18) {
      const pct = ((curMonthTotal - avgMonth) / avgMonth) * 100;
      const id = `anom-month-${curYM}`;
      alerts.push({
        id,
        severity: pct >= 35 ? 'High Priority' : 'Warning',
        title: `Monthly outflow is ${pct.toFixed(0)}% higher than historical trend`,
        currentAmount: Number(curMonthTotal.toFixed(2)),
        baselineAmount: Number(avgMonth.toFixed(2)),
        reason: `Month-to-date expenses (${curMonthTotal.toFixed(2)}) already exceed your ${pastMonths.length}-month average (${avgMonth.toFixed(2)}).`,
        recommendation: 'Review your top 3 categories in the Monthly Report and pause non-essential subscriptions if needed.',
        dismissed: dismissed.has(id),
      });
    }
  }

  const order = { 'High Priority': 0, Warning: 1, Informational: 2 };
  return alerts.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));
}

export function buildMonthlyReport(workspace, year, monthIndex) {
  const transactions = workspace?.transactions || [];
  const categories = workspace?.categories || [];
  const ym = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const prevDate = new Date(year, monthIndex - 1, 1);
  const prevYM = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const monthTx = transactions.filter((t) => t.date?.startsWith(ym));
  const prevTx = transactions.filter((t) => t.date?.startsWith(prevYM));

  const totalIncome = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpenses = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
  const monthlyBudget = Number(workspace?.monthlyBudget || 0);
  const budgetUtilization = monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0;

  const prevIncome = prevTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevExpenses = prevTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevSavings = prevIncome - prevExpenses;

  const pctDelta = (curr, prev) => (prev === 0 ? (curr > 0 ? 100 : 0) : ((curr - prev) / Math.abs(prev)) * 100);

  const expenseTx = monthTx.filter((t) => t.type === 'expense');
  const highestExpense = [...expenseTx].sort((a, b) => Number(b.amount) - Number(a.amount))[0] || null;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const dailyAverage = totalExpenses / daysInMonth;

  const cashSpending = expenseTx
    .filter((t) => (t.paymentMethod || '').toLowerCase().includes('cash'))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const digitalSpending = totalExpenses - cashSpending;

  const catBreakdown = buildCategoryBreakdown(workspace, monthTx).map((c) => {
    const prevCatSpent = prevTx
      .filter((t) => t.type === 'expense' && t.categoryId === c.id)
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    return {
      ...c,
      prevSpent: Number(prevCatSpent.toFixed(2)),
      deltaPct: pctDelta(c.spent, prevCatSpent),
    };
  });

  // Daily spending chart across days of the month
  const dailySeries = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = String(i + 1).padStart(2, '0');
    const dateKey = `${ym}-${dayStr}`;
    const spent = expenseTx
      .filter((t) => t.date === dateKey)
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    return { day: String(i + 1), date: dateKey, spent: Number(spent.toFixed(2)) };
  });

  // 6-month trend ending at selected month
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let running = 0;
  const trendSeries = [];
  for (let offset = -5; offset <= 0; offset++) {
    const d = new Date(year, monthIndex + offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const list = transactions.filter((t) => t.date?.startsWith(key));
    const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    running += inc - exp;
    trendSeries.push({
      label: `${monthLabels[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      income: Number(inc.toFixed(2)),
      expense: Number(exp.toFixed(2)),
      savings: Number((inc - exp).toFixed(2)),
      cumulativeSavings: Number(running.toFixed(2)),
    });
  }

  return {
    ym,
    label: `${monthLabels[monthIndex]} ${year}`,
    overview: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netSavings: Number(netSavings.toFixed(2)),
      savingsRate: Number(savingsRate.toFixed(1)),
      transactionCount: monthTx.length,
      budgetUtilization: Number(budgetUtilization.toFixed(1)),
      monthlyBudget,
    },
    analysis: {
      catBreakdown,
      topFiveCategories: catBreakdown.filter((c) => c.spent > 0).slice(0, 5),
      highestExpense,
      dailyAverage: Number(dailyAverage.toFixed(2)),
      cashSpending: Number(cashSpending.toFixed(2)),
      digitalSpending: Number(digitalSpending.toFixed(2)),
    },
    comparison: {
      prevIncome: Number(prevIncome.toFixed(2)),
      prevExpenses: Number(prevExpenses.toFixed(2)),
      prevSavings: Number(prevSavings.toFixed(2)),
      incomeGrowth: Number(pctDelta(totalIncome, prevIncome).toFixed(1)),
      expenseGrowth: Number(pctDelta(totalExpenses, prevExpenses).toFixed(1)),
      savingsImprovement: Number(pctDelta(netSavings, prevSavings).toFixed(1)),
    },
    charts: {
      dailySeries,
      trendSeries,
    },
    transactions: monthTx,
  };
}

export function computeSplitGroupBalances(group) {
  const members = group?.members || [];
  const expenses = group?.expenses || [];
  const settlements = group?.settlements || [];

  const balances = {};
  members.forEach((m) => {
    balances[m.id] = { id: m.id, name: m.name, isSelf: Boolean(m.isSelf), paid: 0, share: 0, net: 0 };
  });

  let totalExpenses = 0;
  expenses.forEach((ex) => {
    const amt = Number(ex.amount || 0);
    totalExpenses += amt;
    if (balances[ex.paidById]) balances[ex.paidById].paid += amt;
    (ex.splits || []).forEach((sp) => {
      if (balances[sp.memberId]) balances[sp.memberId].share += Number(sp.amount || 0);
    });
  });

  Object.values(balances).forEach((b) => {
    b.net = b.paid - b.share;
  });

  settlements.forEach((st) => {
    const amt = Number(st.amount || 0);
    if (balances[st.fromId]) balances[st.fromId].net += amt;
    if (balances[st.toId]) balances[st.toId].net -= amt;
  });

  // Simplify debts (creditors vs debtors)
  const debtors = Object.values(balances)
    .filter((b) => b.net < -0.01)
    .map((b) => ({ ...b, rem: Math.abs(b.net) }))
    .sort((a, b) => b.rem - a.rem);
  const creditors = Object.values(balances)
    .filter((b) => b.net > 0.01)
    .map((b) => ({ ...b, rem: b.net }))
    .sort((a, b) => b.rem - a.rem);

  const debts = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const settleAmt = Math.min(d.rem, c.rem);
    if (settleAmt > 0.01) {
      debts.push({
        fromId: d.id,
        fromName: d.name,
        fromIsSelf: d.isSelf,
        toId: c.id,
        toName: c.name,
        toIsSelf: c.isSelf,
        amount: Number(settleAmt.toFixed(2)),
      });
    }
    d.rem -= settleAmt;
    c.rem -= settleAmt;
    if (d.rem < 0.01) i++;
    if (c.rem < 0.01) j++;
  }

  const selfMember = Object.values(balances).find((b) => b.isSelf);
  const selfNet = selfMember ? Number(selfMember.net.toFixed(2)) : 0;

  return {
    totalExpenses: Number(totalExpenses.toFixed(2)),
    memberBalances: Object.values(balances).map((b) => ({
      ...b,
      paid: Number(b.paid.toFixed(2)),
      share: Number(b.share.toFixed(2)),
      net: Number(b.net.toFixed(2)),
    })),
    debts,
    selfNet,
  };
}
