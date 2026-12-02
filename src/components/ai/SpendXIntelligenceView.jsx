import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, Send, Sparkles, ShieldAlert, BarChart2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useSpendX } from '../../context/SpendXContext';
import {
  buildCategoryBreakdown,
  buildMonthComparison,
  computeDashboardMetrics,
  computeSafeToSpend,
  computeSubscriptionMetrics,
  detectSpendingAnomalies,
  formatMoney,
  getSubscriptionMonthlyAmount,
} from '../../utils/finance';

const SUGGESTED_QUESTIONS = [
  'Where did my money go this month?',
  'How much did I spend on shopping?',
  'Why am I overspending?',
  'How can I save 5000 next month?',
  'Can I afford to buy a new phone?',
  'Which subscription costs me the most?',
  'How much money can I safely spend this week?',
  'Compare my expenses with last month.',
];

// Client-side deterministic fallback if backend is offline
function localFallbackReply(question, ctx) {
  const q = question.toLowerCase();
  const f = (v) => formatMoney(v, ctx.currency);
  const sorted = [...ctx.categories].sort((a, b) => b.spent - a.spent);
  if (q.includes('safe') || q.includes('week')) {
    return {
      answer: `Actual Safe-to-Spend is **${f(ctx.safeToSpend)}**, allowing an estimated **${f(ctx.safeWeekly)}/week** or **${f(ctx.safeDaily)}/day** after upcoming bills (${f(ctx.upcomingBills)}) and reserved savings (${f(ctx.reservedSavings)}).`,
      highlights: [
        { label: 'Safe-to-Spend', value: f(ctx.safeToSpend) },
        { label: 'Weekly Limit', value: f(ctx.safeWeekly) },
      ],
      isEstimate: true,
      provider: 'offline-fallback',
    };
  }
  return {
    answer: `This month you have **${f(ctx.monthIncome)}** in actual income and **${f(ctx.monthExpense)}** in actual expenses. Top category: **${sorted[0]?.name || 'None'} (${f(sorted[0]?.spent || 0)})**.`,
    highlights: [
      { label: 'Month Spend', value: f(ctx.monthExpense) },
      { label: 'Safe-to-Spend', value: f(ctx.safeToSpend) },
    ],
    chart: sorted.filter((c) => c.spent > 0).slice(0, 5).map((c) => ({ name: c.name.split(' ')[0], value: c.spent })),
    isEstimate: false,
    provider: 'offline-fallback',
  };
}

export function useSpendXIntelligence() {
  const { appState, activeWorkspace, currency } = useSpendX();
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      answer:
        'Welcome to **SpendX Intelligence**. I analyze your actual transactions, budgets, subscriptions, goals, and Safe-to-Spend liquidity—never inventing figures or executing transactions automatically.',
      highlights: [],
      isEstimate: false,
    },
  ]);
  const [loading, setLoading] = useState(false);

  const financialContext = useMemo(() => {
    const metrics = computeDashboardMetrics(activeWorkspace, 'month');
    const comp = buildMonthComparison(activeWorkspace?.transactions || []);
    const safe = computeSafeToSpend(activeWorkspace, appState?.profile);
    const cats = buildCategoryBreakdown(activeWorkspace, metrics.filteredTransactions);
    const subMetrics = computeSubscriptionMetrics(activeWorkspace?.subscriptions || []);
    const anomalies = detectSpendingAnomalies(activeWorkspace).filter((a) => !a.dismissed);

    return {
      currency,
      workspaceName: activeWorkspace?.name,
      netBalance: safe.availableBalance,
      monthIncome: metrics.totalIncome,
      monthExpense: metrics.totalExpenses,
      prevMonthExpense: comp.previous.expense,
      monthlyBudget: metrics.monthlyBudget,
      safeToSpend: safe.safeToSpend,
      safeDaily: safe.dailyLimit,
      safeWeekly: safe.weeklyLimit,
      upcomingBills: safe.upcomingBills,
      reservedSavings: safe.reservedSavings,
      categories: cats.map((c) => ({
        name: c.name,
        spent: c.spent,
        budget: c.budget,
        share: c.share,
        count: c.count,
      })),
      subscriptions: (activeWorkspace?.subscriptions || []).map((s) => ({
        name: s.name,
        amount: s.amount,
        frequency: s.frequency,
        status: s.status,
        monthlyEquivalent: getSubscriptionMonthlyAmount(s),
      })),
      monthlySubscriptionTotal: subMetrics.monthlyTotal,
      goals: (activeWorkspace?.savingsGoals || []).map((g) => ({
        name: g.name,
        target: g.target,
        saved: g.saved,
      })),
      anomalies: anomalies.slice(0, 4).map((a) => ({ title: a.title, reason: a.reason, severity: a.severity })),
    };
  }, [activeWorkspace, appState?.profile, currency]);

  const ask = async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', answer: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const token = localStorage.getItem('spendx_auth_token');
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: trimmed,
          context: financialContext,
          isDemo: Boolean(appState?.isDemo),
        }),
      });
      const data = res.ok ? await res.json() : localFallbackReply(trimmed, financialContext);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', ...data },
      ]);
    } catch {
      const fb = localFallbackReply(trimmed, financialContext);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', ...fb },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return { messages, loading, ask, currency, financialContext };
}

function renderFormattedText(text = '') {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-bold text-[#F4D58D]">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export default function SpendXIntelligenceView({ embedded = false }) {
  const { messages, loading, ask, currency } = useSpendXIntelligence();
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  const send = async (q) => {
    const val = q ?? input;
    if (!val.trim()) return;
    if (!q) setInput('');
    await ask(val);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  return (
    <div className={embedded ? 'flex h-full flex-col' : 'space-y-5'}>
      {!embedded && (
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Context-Aware Financial Advisor
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">SpendX Intelligence</h1>
        </div>
      )}

      {/* Suggested Questions */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => send(q)}
            className="glass-panel shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:border-[#D6AD60]/60 hover:text-[#F4D58D]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Stream */}
      <div
        className={`glass-panel-gold flex flex-col justify-between rounded-3xl p-4 ${
          embedded ? 'flex-1 min-h-0' : 'min-h-[460px]'
        }`}
      >
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:max-w-[78%] sm:text-sm ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white'
                    : 'border border-purple-500/20 bg-black/20 dark:bg-black/40'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[var(--sx-muted)]">
                    <span className="flex items-center gap-1 font-semibold text-[#D6AD60]">
                      <Sparkles className="h-3 w-3" /> SpendX Intelligence
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold ${
                        m.isEstimate
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {m.isEstimate ? 'Estimate + Actuals' : 'Actual Data'}
                    </span>
                  </div>
                )}

                <div>{renderFormattedText(m.answer)}</div>

                {Array.isArray(m.highlights) && m.highlights.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {m.highlights.map((h) => (
                      <div
                        key={h.label}
                        className="rounded-xl border border-purple-500/20 bg-black/20 p-2"
                      >
                        <p className="text-[10px] text-[var(--sx-muted)]">{h.label}</p>
                        <p className="font-mono text-xs font-bold text-[#F4D58D]">{h.value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {Array.isArray(m.chart) && m.chart.length > 0 && (
                  <div className="mt-3 rounded-xl border border-purple-500/15 bg-black/20 p-2">
                    <div className="mb-1 flex items-center gap-1 text-[10px] text-[var(--sx-muted)]">
                      <BarChart2 className="h-3 w-3 text-[#D6AD60]" />
                      <span>Data Snapshot</span>
                    </div>
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={m.chart}>
                          <XAxis dataKey="name" tick={{ fill: '#A5A0B2', fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis hide />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#08070D',
                              border: '1px solid rgba(214,173,96,0.4)',
                              borderRadius: '10px',
                              fontSize: '11px',
                              color: '#fff',
                            }}
                            formatter={(val) => formatMoney(val, currency)}
                          />
                          <Bar dataKey="value" fill="#D6AD60" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#F4D58D]">
              <span className="h-2 w-2 animate-ping rounded-full bg-[#D6AD60]" />
              <span>Analyzing your live workspace ledger...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="mt-3 flex items-center gap-2 border-t border-purple-500/20 pt-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about spending, budgets, subscriptions, or affordability..."
            className="flex-1 rounded-2xl border border-purple-500/25 bg-black/15 px-4 py-2.5 text-xs outline-none focus:border-[#D6AD60] dark:bg-black/35 sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </form>

        <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[var(--sx-muted)]">
          <ShieldAlert className="h-3 w-3 text-[#D6AD60]" />
          Read-only advisor: SpendX Intelligence never invents numbers or executes transactions automatically.
        </p>
      </div>
    </div>
  );
}
