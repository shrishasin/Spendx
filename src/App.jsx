import React, { useState } from 'react';
import { SpendXProvider, useSpendX } from './context/SpendXContext';
import StartupIntro from './components/intro/StartupIntro';
import AuthPortal from './components/auth/AuthPortal';
import AppShell from './components/layout/AppShell';

function SpendXRoot() {
  const { appState, loadingSession } = useSpendX();
  const [showIntro, setShowIntro] = useState(true);

  if (showIntro) {
    return <StartupIntro onComplete={() => setShowIntro(false)} />;
  }

  if (loadingSession) {
    return (
      <div className="spendx-ambient-bg flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#D6AD60] border-t-transparent" />
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F4D58D]">
            Synchronizing SpendX Vault
          </p>
        </div>
      </div>
    );
  }

  if (!appState) {
    return <AuthPortal onReplayIntro={() => setShowIntro(true)} />;
  }

  return <AppShell onReplayIntro={() => setShowIntro(true)} />;
}

export default function App() {
  return (
    <SpendXProvider>
      <SpendXRoot />
    </SpendXProvider>
  );
}
