import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Lock, Mail, User, ArrowRight, Play, ShieldCheck, Sun, Moon } from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { CURRENCY_CONFIG } from '../../utils/finance';

export default function AuthPortal({ onReplayIntro }) {
  const { login, register, enterDemoMode } = useSpendX();
  const [mode, setMode] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [seedWithSample, setSeedWithSample] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [localTheme, setLocalTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );

  const togglePortalTheme = () => {
    const next = localTheme === 'dark' ? 'light' : 'dark';
    setLocalTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password, currency, seedWithSample });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      await enterDemoMode(false);
    } catch (err) {
      setError(err.message || 'Unable to launch demo mode');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="spendx-ambient-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-5 top-5 flex items-center gap-2">
        {onReplayIntro && (
          <button
            onClick={onReplayIntro}
            className="glass-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:border-[#D6AD60]/60"
          >
            <Play className="h-3.5 w-3.5 text-[#D6AD60]" />
            <span>Replay Intro</span>
          </button>
        )}
        <button
          onClick={togglePortalTheme}
          className="glass-panel rounded-full p-2.5 transition hover:border-[#A855F7]/50"
          aria-label="Toggle Theme"
        >
          {localTheme === 'dark' ? <Sun className="h-4 w-4 text-[#F4D58D]" /> : <Moon className="h-4 w-4 text-[#7029D9]" />}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="grid w-full max-w-4xl gap-6 lg:grid-cols-12"
      >
        {/* Brand & Demo Column */}
        <div className="glass-panel-gold flex flex-col justify-between rounded-3xl p-7 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7029D9] via-[#160D29] to-[#D6AD60]/40 border border-[#D6AD60]/50 shadow-neon-purple">
                <span className="gold-gradient-text font-display text-xl font-bold">SX</span>
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold">
                  Spend<span className="gold-gradient-text">X</span>
                </h1>
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--sx-muted)]">
                  Track Smarter. Spend Better.
                </p>
              </div>
            </div>

            <h2 className="mt-7 font-display text-2xl font-bold leading-snug">
              Private Wealth Intelligence, Reimagined in 3D.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--sx-muted)]">
              Multi-workspace expense intelligence, real-time wallet tracking, interactive 3D visualizations, and smart budget telemetry.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-[#D6AD60]/35 bg-gradient-to-br from-[#7029D9]/20 via-transparent to-[#D6AD60]/15 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D6AD60]">
              <Sparkles className="h-4 w-4" />
              <span>Instant Sandbox</span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--sx-muted)]">
              Explore SpendX immediately with realistic multi-workspace sample data. Isolated from real user accounts.
            </p>
            <button
              type="button"
              onClick={handleDemo}
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-sm font-bold text-[#08070D] shadow-neon-gold transition hover:brightness-105 disabled:opacity-60"
            >
              <span>Launch Live Demo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Auth Form Column */}
        <div className="glass-panel rounded-3xl p-7 lg:col-span-7">
          <div className="flex gap-2 rounded-2xl border border-purple-500/20 bg-black/10 p-1 dark:bg-black/30">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white shadow-neon-purple'
                  : 'text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#A855F7] text-white shadow-neon-purple'
                  : 'text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sx-muted)]" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aria Vance"
                    className="w-full rounded-xl border border-purple-500/20 bg-black/10 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#A855F7] dark:bg-black/30"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sx-muted)]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-purple-500/20 bg-black/10 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#A855F7] dark:bg-black/30"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sx-muted)]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-purple-500/20 bg-black/10 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#A855F7] dark:bg-black/30"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--sx-muted)]">
                    Base Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-purple-500/20 bg-black/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#A855F7] dark:bg-[#120B22]"
                  >
                    {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                      <option key={code} value={code}>
                        {code} ({cfg.symbol.trim()}) — {cfg.name}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-purple-500/20 bg-black/10 px-3.5 py-2.5 text-xs dark:bg-black/25">
                  <input
                    type="checkbox"
                    checked={seedWithSample}
                    onChange={(e) => setSeedWithSample(e.target.checked)}
                    className="h-4 w-4 accent-[#A855F7]"
                  />
                  <span>Pre-fill starter workspaces</span>
                </label>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7029D9] via-[#A855F7] to-[#7029D9] py-3 text-sm font-bold text-white shadow-neon-purple transition hover:brightness-110 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{loading ? 'Authenticating...' : mode === 'login' ? 'Unlock SpendX Vault' : 'Create Protected Vault'}</span>
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
