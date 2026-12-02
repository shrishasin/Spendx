import React, { useMemo, useRef, useState } from 'react';
import {
  ScanLine,
  Camera,
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Link2,
  Sparkles,
} from 'lucide-react';
import { useSpendX } from '../../context/SpendXContext';
import { formatMoney, toLocalDateKey } from '../../utils/finance';
import { processReceiptFile } from '../../utils/receiptOcr';

export default function ReceiptScannerView() {
  const {
    activeWorkspace,
    currency,
    saveReceiptAndTransaction,
    attachReceiptToTransaction,
    deleteReceipt,
    pushToast,
  } = useSpendX();

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const categories = activeWorkspace?.categories || [];
  const wallets = activeWorkspace?.wallets || [];
  const receipts = activeWorkspace?.receipts || [];
  const transactions = activeWorkspace?.transactions || [];

  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [queue, setQueue] = useState([]); // Pending extracted receipts awaiting user confirmation
  const [selectedQueueIdx, setSelectedQueueIdx] = useState(0);
  const [attachTargetTxId, setAttachTargetTxId] = useState('');

  const activeDraft = queue[selectedQueueIdx] || null;

  const isDuplicate = useMemo(() => {
    if (!activeDraft) return false;
    const sig = `${(activeDraft.merchant || '').trim().toLowerCase()}|${activeDraft.date}|${Number(activeDraft.total || 0)}`;
    const dupReceipt = receipts.some((r) => r.signature === sig);
    const dupTx = transactions.some(
      (t) =>
        t.type === 'expense' &&
        t.date === activeDraft.date &&
        Math.abs(Number(t.amount) - Number(activeDraft.total || 0)) < 0.01 &&
        t.name.toLowerCase().includes((activeDraft.merchant || '').trim().toLowerCase().slice(0, 5))
    );
    return dupReceipt || dupTx;
  }, [activeDraft, receipts, transactions]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setScanning(true);
    setProgress(5);
    const extracted = [];
    try {
      for (const file of files) {
        const res = await processReceiptFile(file, categories, (p) => setProgress(p));
        extracted.push({
          ...res,
          walletId: wallets[0]?.id || '',
          paymentMethod: 'SpendX Card',
          notes: res.items?.length ? `Items: ${res.items.map((i) => i.name).slice(0, 3).join(', ')}` : 'OCR Receipt',
        });
      }
      setQueue((prev) => [...prev, ...extracted]);
      if (queue.length === 0) setSelectedQueueIdx(0);
      pushToast(`OCR extracted ${extracted.length} receipt${extracted.length > 1 ? 's' : ''} for review`, 'gold');
    } catch {
      pushToast('OCR failed on file. You can still enter receipt details manually.', 'warning');
    } finally {
      setScanning(false);
      setProgress(0);
    }
  };

  const updateDraft = (patch) => {
    setQueue((prev) => prev.map((item, idx) => (idx === selectedQueueIdx ? { ...item, ...patch } : item)));
  };

  const handleConfirmSave = (e) => {
    e.preventDefault();
    if (!activeDraft || !activeDraft.merchant.trim() || !activeDraft.total || Number(activeDraft.total) <= 0) {
      pushToast('Enter a valid merchant name and total amount before confirming', 'warning');
      return;
    }

    const sig = `${activeDraft.merchant.trim().toLowerCase()}|${activeDraft.date}|${Number(activeDraft.total)}`;
    saveReceiptAndTransaction(
      { ...activeDraft, signature: sig },
      {
        name: activeDraft.merchant,
        amount: Number(activeDraft.total),
        categoryId: activeDraft.categoryId,
        walletId: activeDraft.walletId || wallets[0]?.id,
        paymentMethod: activeDraft.paymentMethod,
        date: activeDraft.date || toLocalDateKey(new Date()),
        notes: activeDraft.notes,
      }
    );

    const remaining = queue.filter((_, idx) => idx !== selectedQueueIdx);
    setQueue(remaining);
    setSelectedQueueIdx(0);
  };

  const handleAttachExisting = () => {
    if (!activeDraft || !attachTargetTxId) return;
    attachReceiptToTransaction(activeDraft, attachTargetTxId);
    const remaining = queue.filter((_, idx) => idx !== selectedQueueIdx);
    setQueue(remaining);
    setSelectedQueueIdx(0);
    setAttachTargetTxId('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6AD60]">
              OCR Document Intelligence
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Smart Receipt Scanner</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold hover:border-[#D6AD60]/50"
          >
            <Camera className="h-4 w-4 text-[#A855F7]" />
            <span>Camera</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-4 py-2.5 text-xs font-bold text-[#08070D] shadow-neon-gold"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Image / PDF</span>
          </button>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      </div>

      {/* Upload Dropzone / Progress */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="glass-panel-gold flex flex-col items-center justify-center rounded-3xl border-dashed p-6 text-center"
      >
        {scanning ? (
          <div className="w-full max-w-sm space-y-2">
            <p className="text-xs font-bold text-[#F4D58D]">Running OCR Extraction... {progress}%</p>
            <div className="h-2.5 overflow-hidden rounded-full bg-purple-500/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7029D9] to-[#F4D58D] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <ScanLine className="h-8 w-8 text-[#D6AD60]" />
            <p className="mt-2 text-sm font-bold">Drop receipts, bills, or PDFs here (multi-upload supported)</p>
            <p className="mt-1 text-xs text-[var(--sx-muted)]">
              OCR extracts merchant, date, total, tax & items. Nothing is posted until you confirm.
            </p>
          </>
        )}
      </div>

      {/* Pending Review Queue */}
      {queue.length > 0 && activeDraft && (
        <div className="glass-panel-gold rounded-3xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#D6AD60]" />
              <h3 className="font-display text-lg font-bold">
                Review Extracted Receipt ({selectedQueueIdx + 1} of {queue.length})
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {activeDraft.confidence != null && (
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    activeDraft.confidence >= 70
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  OCR Confidence: {activeDraft.confidence}%
                </span>
              )}
              {queue.length > 1 && (
                <div className="flex gap-1">
                  {queue.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedQueueIdx(idx)}
                      className={`h-7 w-7 rounded-full text-xs font-bold ${
                        idx === selectedQueueIdx ? 'bg-[#D6AD60] text-[#08070D]' : 'glass-panel'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isDuplicate && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Possible Duplicate Receipt:</strong> A matching merchant, date, and total already exists in your ledger.
              </span>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-purple-500/20 bg-black/20 p-3 lg:col-span-4">
              {activeDraft.imageDataUrl ? (
                <img
                  src={activeDraft.imageDataUrl}
                  alt="Receipt preview"
                  className="max-h-72 rounded-xl object-contain"
                />
              ) : (
                <div className="flex flex-col items-center py-10 text-xs text-[var(--sx-muted)]">
                  <FileText className="mb-2 h-10 w-10 text-[#D6AD60]" />
                  <span>{activeDraft.fileName}</span>
                </div>
              )}
            </div>

            {/* Editable Fields */}
            <form onSubmit={handleConfirmSave} className="space-y-3 lg:col-span-8">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Merchant Name</label>
                  <input
                    type="text"
                    required
                    value={activeDraft.merchant}
                    onChange={(e) => updateDraft({ merchant: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Date</label>
                  <input
                    type="date"
                    required
                    value={activeDraft.date}
                    onChange={(e) => updateDraft({ date: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                    Total Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={activeDraft.total}
                    onChange={(e) => updateDraft({ total: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs font-bold outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">
                    Tax Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={activeDraft.tax}
                    onChange={(e) => updateDraft({ tax: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 font-mono text-xs outline-none dark:bg-black/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Suggested Category</label>
                  <select
                    value={activeDraft.categoryId}
                    onChange={(e) => updateDraft({ categoryId: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--sx-muted)]">Wallet</label>
                  <select
                    value={activeDraft.walletId}
                    onChange={(e) => updateDraft({ walletId: e.target.value })}
                    className="w-full rounded-xl border border-purple-500/25 bg-black/15 px-3 py-2 text-xs outline-none dark:bg-[#120B22]"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeDraft.items?.length > 0 && (
                <div className="rounded-2xl border border-purple-500/15 bg-black/15 p-3">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D6AD60]">
                    Extracted Line Items
                  </p>
                  <div className="max-h-24 space-y-1 overflow-y-auto text-xs">
                    {activeDraft.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{it.name}</span>
                        <span className="font-mono">{formatMoney(it.price, currency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1.5">
                  <select
                    value={attachTargetTxId}
                    onChange={(e) => setAttachTargetTxId(e.target.value)}
                    className="max-w-[180px] rounded-xl border border-purple-500/25 bg-black/15 px-2.5 py-2 text-xs outline-none dark:bg-[#120B22]"
                  >
                    <option value="">Attach to existing tx...</option>
                    {transactions.slice(0, 20).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.date})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!attachTargetTxId}
                    onClick={handleAttachExisting}
                    className="flex items-center gap-1 rounded-xl border border-purple-500/30 px-3 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Attach</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQueue((q) => q.filter((_, i) => i !== selectedQueueIdx));
                      setSelectedQueueIdx(0);
                    }}
                    className="rounded-xl border border-purple-500/25 px-3 py-2 text-xs font-semibold"
                  >
                    Discard
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D6AD60] to-[#F4D58D] px-5 py-2 text-xs font-bold text-[#08070D]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm & Create Transaction</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt History */}
      <div className="glass-panel rounded-3xl p-5">
        <h3 className="font-display text-lg font-bold">Receipt Vault History ({receipts.length})</h3>
        {receipts.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--sx-muted)]">
            No scanned receipts archived yet. Upload or snap a receipt above!
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {receipts.map((r) => (
              <div key={r.id} className="rounded-2xl border border-purple-500/20 bg-black/15 p-4 dark:bg-black/30">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold">{r.merchant}</p>
                    <p className="text-[11px] text-[var(--sx-muted)]">{r.date}</p>
                  </div>
                  <button
                    onClick={() => deleteReceipt(r.id)}
                    className="text-[var(--sx-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {r.imageDataUrl && (
                  <img
                    src={r.imageDataUrl}
                    alt={r.merchant}
                    className="mt-2 h-28 w-full rounded-xl object-cover"
                  />
                )}
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#F4D58D]">{formatMoney(r.total, currency)}</span>
                  {r.tax > 0 && (
                    <span className="text-[11px] text-[var(--sx-muted)]">Tax: {formatMoney(r.tax, currency)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
