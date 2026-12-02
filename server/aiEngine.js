// Secure backend AI provider layer for SpendX Intelligence.
// Reads API keys exclusively from process.env; never exposes keys to frontend.

function formatCurr(val, currency = 'USD') {
  const num = Number(val) || 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function buildDeterministicFinancialReply(question, context = {}) {
  const q = String(question || '').toLowerCase();
  const currency = context.currency || 'USD';
  const f = (v) => formatCurr(v, currency);

  const monthIncome = Number(context.monthIncome || 0);
  const monthExpense = Number(context.monthExpense || 0);
  const prevMonthExpense = Number(context.prevMonthExpense || 0);
  const netBalance = Number(context.netBalance || 0);
  const safeToSpend = Number(context.safeToSpend || 0);
  const safeDaily = Number(context.safeDaily || 0);
  const safeWeekly = Number(context.safeWeekly || 0);
  const upcomingBills = Number(context.upcomingBills || 0);
  const reservedSavings = Number(context.reservedSavings || 0);
  const monthlyBudget = Number(context.monthlyBudget || 0);
  const categories = Array.isArray(context.categories) ? context.categories : [];
  const subscriptions = Array.isArray(context.subscriptions) ? context.subscriptions : [];
  const goals = Array.isArray(context.goals) ? context.goals : [];
  const anomalies = Array.isArray(context.anomalies) ? context.anomalies : [];

  const sortedCats = [...categories].sort((a, b) => b.spent - a.spent);
  const topCat = sortedCats[0];
  const activeSubs = subscriptions.filter((s) => s.status === 'Active');
  const sortedSubs = [...activeSubs].sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);

  // 1. Shopping / specific category lookup
  const matchedCat = categories.find((c) => q.includes(c.name.toLowerCase().split(' ')[0]));
  if (matchedCat && (q.includes('spend') || q.includes('spent') || q.includes('much') || q.includes('how'))) {
    const pct = matchedCat.budget > 0 ? ((matchedCat.spent / matchedCat.budget) * 100).toFixed(1) : 'N/A';
    return {
      answer: `Actual Spend in **${matchedCat.name}** this month is **${f(matchedCat.spent)}** across ${matchedCat.count} transaction(s). Your assigned budget is **${f(matchedCat.budget)}** (${pct}% utilized).`,
      highlights: [
        { label: `${matchedCat.name} Spent`, value: f(matchedCat.spent) },
        { label: 'Category Budget', value: f(matchedCat.budget) },
        { label: 'Remaining', value: f(matchedCat.budget - matchedCat.spent) },
      ],
      chart: sortedCats.slice(0, 5).map((c) => ({ name: c.name.split(' ')[0], value: c.spent })),
      isEstimate: false,
    };
  }

  // 2. Where did my money go this month?
  if (q.includes('where') || q.includes('go this month') || q.includes('breakdown')) {
    const top3 = sortedCats.filter((c) => c.spent > 0).slice(0, 3);
    if (top3.length === 0) {
      return {
        answer: `You have **${f(monthExpense)}** in recorded expenses this month so far. Add or scan transactions to see a category breakdown.`,
        highlights: [{ label: 'Total Spent', value: f(monthExpense) }],
        isEstimate: false,
      };
    }
    const listText = top3
      .map((c, idx) => `${idx + 1}. **${c.name}**: ${f(c.spent)} (${c.share}% of spend)`)
      .join('\n');
    return {
      answer: `Here is your actual spending breakdown for this month (**${f(monthExpense)}** total out of **${f(monthIncome)}** income):\n\n${listText}`,
      highlights: [
        { label: 'Monthly Spend', value: f(monthExpense) },
        { label: 'Top Category', value: topCat ? `${topCat.name} (${f(topCat.spent)})` : '—' },
        { label: 'Net Cashflow', value: f(monthIncome - monthExpense) },
      ],
      chart: sortedCats.filter((c) => c.spent > 0).slice(0, 6).map((c) => ({ name: c.name.split(' ')[0], value: c.spent })),
      isEstimate: false,
    };
  }

  // 3. Subscriptions question
  if (q.includes('subscription') || q.includes('recurring')) {
    const monthlySubTotal = activeSubs.reduce((s, sub) => s + Number(sub.monthlyEquivalent || 0), 0);
    const highest = sortedSubs[0];
    if (!highest) {
      return {
        answer: `You currently have no active recurring subscriptions recorded in this workspace.`,
        highlights: [{ label: 'Active Subscriptions', value: '0' }],
        isEstimate: false,
      };
    }
    return {
      answer: `Your highest-cost active subscription is **${highest.name}** at **${f(highest.amount)}** (${highest.frequency}). Across **${activeSubs.length}** active subscriptions, your estimated recurring run-rate is **${f(monthlySubTotal)}/month** (**${f(monthlySubTotal * 12)}/year**).`,
      highlights: [
        { label: 'Top Subscription', value: `${highest.name} (${f(highest.amount)})` },
        { label: 'Est. Monthly Total', value: f(monthlySubTotal) },
        { label: 'Est. Annual Total', value: f(monthlySubTotal * 12) },
      ],
      chart: sortedSubs.slice(0, 5).map((s) => ({ name: s.name, value: Number(s.monthlyEquivalent.toFixed(2)) })),
      isEstimate: true,
    };
  }

  // 4. Safe-to-Spend / This week
  if (q.includes('safe') || q.includes('this week') || q.includes('can i spend')) {
    return {
      answer: `Based on your actual wallet liquidity (**${f(netBalance)}**) minus upcoming unpaid bills (**${f(upcomingBills)}**) and reserved savings (**${f(reservedSavings)}**), your current **Safe-to-Spend** balance is **${f(safeToSpend)}**.\n\n• Estimated safe weekly pace: **${f(safeWeekly)}**\n• Estimated safe daily limit: **${f(safeDaily)}**`,
      highlights: [
        { label: 'Safe-to-Spend', value: f(safeToSpend) },
        { label: 'Est. Weekly Limit', value: f(safeWeekly) },
        { label: 'Upcoming Bills', value: f(upcomingBills) },
      ],
      isEstimate: false,
    };
  }

  // 5. Compare with last month
  if (q.includes('compare') || q.includes('last month') || q.includes('previous')) {
    const diff = monthExpense - prevMonthExpense;
    const pct = prevMonthExpense > 0 ? ((diff / prevMonthExpense) * 100).toFixed(1) : '0.0';
    return {
      answer: `Actual spending this month is **${f(monthExpense)}** compared to **${f(prevMonthExpense)}** last month (${diff >= 0 ? '+' : ''}${f(diff)}, or **${diff >= 0 ? '+' : ''}${pct}%**).`,
      highlights: [
        { label: 'This Month', value: f(monthExpense) },
        { label: 'Last Month', value: f(prevMonthExpense) },
        { label: 'Difference', value: `${diff >= 0 ? '+' : ''}${f(diff)}` },
      ],
      chart: [
        { name: 'Last Month', value: prevMonthExpense },
        { name: 'This Month', value: monthExpense },
      ],
      isEstimate: false,
    };
  }

  // 6. Why overspending / alerts
  if (q.includes('overspend') || q.includes('why') || q.includes('alert') || q.includes('unusual')) {
    const overCats = sortedCats.filter((c) => c.budget > 0 && c.spent > c.budget);
    const overText =
      overCats.length > 0
        ? `Categories currently over budget: ${overCats.map((c) => `**${c.name}** (${f(c.spent)} / ${f(c.budget)})`).join(', ')}.`
        : monthlyBudget > 0 && monthExpense > monthlyBudget
        ? `Your total monthly spend (**${f(monthExpense)}**) exceeds your overall budget (**${f(monthlyBudget)}**).`
        : `Your overall monthly budget (**${f(monthExpense)}** / **${f(monthlyBudget)}**) is currently within limit.`;
    const anomalyNote =
      anomalies.length > 0
        ? `\n\nTop detected spending anomaly: **${anomalies[0].title}** — ${anomalies[0].reason}`
        : '';
    return {
      answer: `${overText}${anomalyNote}`,
      highlights: [
        { label: 'Month Spend', value: f(monthExpense) },
        { label: 'Monthly Budget', value: f(monthlyBudget) },
        { label: 'Active Alerts', value: String(anomalies.length) },
      ],
      isEstimate: false,
    };
  }

  // 7. Affordability / How can I save
  if (q.includes('afford') || q.includes('buy') || q.includes('save')) {
    const numMatch = q.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    const targetAmt = numMatch ? Number(numMatch[1]) : Math.max(500, Math.round(monthExpense * 0.15));
    const discretionaryCats = sortedCats.filter((c) => c.spent > 0).slice(0, 3);
    const estCut15 = discretionaryCats.reduce((s, c) => s + c.spent * 0.15, 0);

    if (q.includes('afford') || q.includes('buy')) {
      const canCover = safeToSpend >= targetAmt;
      return {
        answer: `Your actual **Safe-to-Spend** reserve is **${f(safeToSpend)}** (after **${f(upcomingBills)}** upcoming bills and **${f(reservedSavings)}** savings reserves).\n\n${
          numMatch
            ? canCover
              ? `• **Estimate:** A **${f(targetAmt)}** purchase fits within your Safe-to-Spend balance, leaving **${f(safeToSpend - targetAmt)}** discretionary buffer.`
              : `• **Estimate:** A **${f(targetAmt)}** purchase would exceed your current Safe-to-Spend by **${f(targetAmt - safeToSpend)}**. Consider setting it up as a Savings Goal instead.`
            : `Specify a price (e.g., "Can I afford a ${f(1200)} phone?") for an exact affordability check against your **${f(safeToSpend)}** Safe-to-Spend buffer.`
        }`,
        highlights: [
          { label: 'Safe-to-Spend', value: f(safeToSpend) },
          { label: 'Reserved Savings', value: f(reservedSavings) },
          { label: 'Active Goals', value: String(goals.length) },
        ],
        isEstimate: true,
      };
    }

    return {
      answer: `**Estimated Savings Plan for ${f(targetAmt)}:**\nReducing your top 3 active categories (${discretionaryCats.map((c) => c.name).join(', ') || 'discretionary spend'}) by 15% would save approximately **${f(estCut15)}/month** based on your current spending of **${f(monthExpense)}**.${
        sortedSubs.length > 0
          ? ` Pausing your highest subscription (**${sortedSubs[0].name}**, ${f(sortedSubs[0].monthlyEquivalent)}/mo) adds another **${f(sortedSubs[0].monthlyEquivalent)}/month**.`
          : ''
      }`,
      highlights: [
        { label: 'Target Savings', value: f(targetAmt) },
        { label: 'Est. 15% Cut Yield', value: f(estCut15) },
        { label: 'Current Net', value: f(monthIncome - monthExpense) },
      ],
      isEstimate: true,
    };
  }

  // Default executive snapshot
  return {
    answer: `**SpendX Intelligence Snapshot (${currency}):**\n• Actual Wallet Balance: **${f(netBalance)}**\n• Safe-to-Spend: **${f(safeToSpend)}** (after **${f(upcomingBills)}** bills & **${f(reservedSavings)}** savings reserves)\n• This Month: **${f(monthIncome)}** income vs **${f(monthExpense)}** expenses\n• Top Spend Category: **${topCat ? `${topCat.name} (${f(topCat.spent)})` : 'None yet'}**\n\nAsk me about your category spend, subscriptions, monthly comparison, or Safe-to-Spend allowance!`,
    highlights: [
      { label: 'Safe-to-Spend', value: f(safeToSpend) },
      { label: 'Month Spend', value: f(monthExpense) },
      { label: 'Month Income', value: f(monthIncome) },
    ],
    chart: sortedCats.filter((c) => c.spent > 0).slice(0, 5).map((c) => ({ name: c.name.split(' ')[0], value: c.spent })),
    isEstimate: false,
  };
}

export async function generateSpendXIntelligenceReply(question, context) {
  const openAiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const fallback = buildDeterministicFinancialReply(question, context);

  const systemPrompt = [
    'You are SpendX Intelligence, a concise personal finance assistant.',
    'STRICT RULES:',
    '1. Only cite numbers present in the provided JSON financial context. Never invent transactions, balances, or prices.',
    '2. Clearly label any projection or savings plan as an Estimate vs Actual figures.',
    '3. Never claim to execute or modify any financial transactions.',
    '4. Keep answers clear, structured, and helpful.',
  ].join(' ');

  if (openAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Financial Context JSON:\n${JSON.stringify(context)}\n\nUser Question: ${question}`,
            },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return { ...fallback, answer: text, provider: 'openai' };
        }
      }
    } catch {
      // Fall back gracefully
    }
  }

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${systemPrompt}\n\nFinancial Context JSON:\n${JSON.stringify(context)}\n\nUser Question: ${question}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { ...fallback, answer: text, provider: 'gemini' };
        }
      }
    } catch {
      // Fall back gracefully
    }
  }

  return { ...fallback, provider: 'spendx-engine' };
}
