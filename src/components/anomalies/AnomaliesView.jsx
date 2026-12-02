import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Info,
  ShieldAlert,
  CheckCircle2,
  RotateCcw,
  Lightbulb,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { detectSpendingAnomalies, formatMoney } from '../../utils/finance';

const SEVERITY_STYLES = {
  'High Priority': {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/10',
    badge: 'bg-rose-500/20 text-rose-300',
    icon: ShieldAlert,
  },
  Warning: {
    border: 'border-amber-400/45',
    bg: 'bg-amber-500/10',
    badge: 'bg-amber-500/20 text-amber-300',
    icon: AlertTriangle,
  },
  Informational: {
    border: 'border-sky-400/35',
    bg: 'bg-sky-500/10',
    badge: 'bg-sky-500/20 text-sky-300',
    icon: Info,
  },
};

export default function AnomaliesView() {
  const { activeWorkspace, currency, dismissAnomaly, resetDismissedAnomalies } = useSpendX();
  const [filter, setFilter] = useState('active'); // active | dismissed | all
  const [severityFilter, setSeverityFilter] = useState('All');

  const allAlerts = useMemo(() => detectSpendingAnomalies(activeWorkspace), [activeWorkspace]);

  const displayed = useMemo(
    () =>
      allAlerts.filter((a) => {
        if (filter === 'active' && a.dismissed) return false;
        if (filter === 'dismissed' && !a.dismissed) return false;
        if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
        return true;
      }),
    [allAlerts, filter, severityFilter]
  );

  const activeCount = allAlerts.filter((a) => !a.dismissed).length;
  const highCount = allAlerts.filter((a) => !a.dismissed && a.severity === 'High Priority').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              Pattern & Variance Analysis
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Unusual Spending Detection</h1>
        </div>

        {allAlerts.some((a) => a.dismissed) && (
          <button
            onClick={resetDismissedAnomalies}
            className="glass-panel flex items-center gap-2 self-start rounded-2xl px-4 py-2 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#D6AD60]" />
            <span>Restore Dismissed</span>
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel-gold rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Active Anomalies</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F4D58D]">{activeCount}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">High Priority</p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-400">{highCount}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Transactions Analyzed</p>
          <p className="mt-1 font-display text-2xl font-bold">
            {(activeWorkspace?.transactions || []).filter((t) => t.type === 'expense').length}
          </p>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {['active', 'dismissed', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                filter === f
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white'
                  : 'glass-panel text-[var(--sx-muted)]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'High Priority', 'Warning', 'Informational'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                severityFilter === sev
                  ? 'bg-[#D6AD60] text-[#08070D]'
                  : 'glass-panel text-[var(--sx-muted)]'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {displayed.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
            <p className="mt-2 text-sm font-bold">No unusual spending anomalies detected</p>
            <p className="mt-1 text-xs text-[var(--sx-muted)]">
              Your recent spending aligns within normal historical variance (or requires more historical months to establish a baseline).
            </p>
          </div>
        ) : (
          displayed.map((a) => {
            const st = SEVERITY_STYLES[a.severity] || SEVERITY_STYLES.Informational;
            const Icon = st.icon;
            return (
              <div
                key={a.id}
                className={`glass-panel rounded-3xl border p-5 ${st.border} ${a.dismissed ? 'opacity-60' : ''}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${st.bg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st.badge}`}>
                          {a.severity}
                        </span>
                        {a.categoryName && (
                          <span className="text-[11px] font-semibold text-[#D6AD60]">{a.categoryName}</span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold">{a.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--sx-muted)]">{a.reason}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p className="font-mono text-base font-bold text-[#F4D58D]">
                        {formatMoney(a.currentAmount, currency)}
                      </p>
                      <p className="text-[10px] text-[var(--sx-muted)]">
                        Baseline: {formatMoney(a.baselineAmount, currency)}
                      </p>
                    </div>

                    {!a.dismissed && (
                      <button
                        onClick={() => dismissAnomaly(a.id)}
                        className="rounded-xl border border-purple-500/25 px-3 py-1.5 text-xs font-semibold hover:border-[#D6AD60] hover:text-[#F4D58D]"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-2xl border border-purple-500/15 bg-black/15 px-3.5 py-2.5 text-xs dark:bg-black/30">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F4D58D]" />
                  <span>
                    <strong className="text-[#F4D58D]">Recommendation:</strong> {a.recommendation}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
