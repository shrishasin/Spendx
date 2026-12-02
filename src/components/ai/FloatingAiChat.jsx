import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainCircuit, X, Maximize2 } from 'lucide-react';
import SpendXIntelligenceView from './SpendXIntelligenceView';
import { useSpendX } from '../../context/SpendXContext';

export default function FloatingAiChat() {
  const { setActivePage, activePage } = useSpendX();
  const [open, setOpen] = useState(false);

  if (activePage === 'ai') return null;

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full border border-[#F4D58D]/50 bg-gradient-to-r from-[#7029D9] via-[#160D29] to-[#D6AD60]/80 px-4 py-3 text-xs font-bold text-white shadow-[0_12px_35px_rgba(112,41,217,0.55)] transition hover:scale-105 lg:bottom-6 lg:right-6"
        aria-label="Open SpendX Intelligence"
      >
        <BrainCircuit className="h-4 w-4 text-[#F4D58D]" />
        <span className="hidden sm:inline">SpendX AI</span>
      </button>

      {/* Expandable Floating Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="glass-panel-gold fixed bottom-24 right-3 z-50 flex h-[70vh] w-[calc(100vw-24px)] max-w-md flex-col rounded-3xl p-4 shadow-2xl sm:right-6 lg:bottom-20"
          >
            <div className="mb-2 flex items-center justify-between border-b border-purple-500/20 pb-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-[#D6AD60]" />
                <span className="font-display text-sm font-bold">SpendX Intelligence</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setOpen(false);
                    setActivePage('ai');
                  }}
                  className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-[#F4D58D]"
                  title="Expand Full View"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-[var(--sx-muted)] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0">
              <SpendXIntelligenceView embedded />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
