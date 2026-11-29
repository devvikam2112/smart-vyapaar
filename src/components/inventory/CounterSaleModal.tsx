'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, MinusCircle, PlusCircle, ShoppingBag, X } from 'lucide-react';
import { UI_STRINGS } from '@/lib/i18n/labels';
import type { InventoryItem, SupportedLanguage } from '@/lib/types/domain';

interface CounterSaleModalProps {
  open: boolean;
  items: InventoryItem[];
  initialItemId?: string;
  initialAction?: 'sell' | 'restock';
  language: SupportedLanguage;
  onClose: () => void;
  onAdjusted: (info: {
    item: InventoryItem;
    action: 'sell' | 'restock';
    amount: number;
    lowStockTriggered: boolean;
  }) => Promise<void> | void;
}

export function CounterSaleModal({
  open,
  items,
  initialItemId,
  initialAction = 'sell',
  language,
  onClose,
  onAdjusted,
}: CounterSaleModalProps) {
  const strings = UI_STRINGS[language];
  const [selectedId, setSelectedId] = useState('');
  const [action, setAction] = useState<'sell' | 'restock'>(initialAction);
  const [amount, setAmount] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAction(initialAction);
    setSelectedId(initialItemId || items[0]?.id || '');
    setAmount('1');
    setError(null);
  }, [open, initialItemId, initialAction, items]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0];
  const numericAmt = Math.max(0, Math.floor(Number(amount) || 0));
  const projectedQty = selectedItem
    ? action === 'sell'
      ? selectedItem.quantity - numericAmt
      : selectedItem.quantity + numericAmt
    : 0;
  const triggersLowStock =
    Boolean(selectedItem) &&
    action === 'sell' &&
    numericAmt > 0 &&
    projectedQty >= 0 &&
    projectedQty <= (selectedItem?.minThreshold ?? 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem || numericAmt < 1) {
      setError('Enter a valid quantity of at least 1 unit.');
      return;
    }
    if (action === 'sell' && numericAmt > selectedItem.quantity) {
      setError(`Only ${selectedItem.quantity} unit(s) currently on shelf.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/inventory/${selectedItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, amount: numericAmt }),
      });
      const data = (await res.json()) as {
        item?: InventoryItem;
        lowStockTriggered?: boolean;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setError(data.error || 'Could not update stock.');
        return;
      }
      await onAdjusted({
        item: data.item,
        action,
        amount: numericAmt,
        lowStockTriggered: Boolean(data.lowStockTriggered),
      });
      onClose();
    } catch {
      setError('Network error while updating stock.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counter-sale-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            <h2 id="counter-sale-modal-title" className="text-base font-bold">
              {strings.counterModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.cancelBtn}
            className="p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600">{strings.counterModalSubtitle}</p>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setAction('sell');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                action === 'sell' ? 'bg-[#0B2545] text-white shadow-sm' : 'text-slate-700'
              }`}
            >
              <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {strings.sellActionTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setAction('restock');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                action === 'restock' ? 'bg-[#15803D] text-white shadow-sm' : 'text-slate-700'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {strings.restockActionTab}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-800"
            >
              {error}
            </p>
          )}

          <div>
            <label htmlFor="counter-item-select" className="block text-xs font-semibold text-slate-800 mb-1">
              {strings.selectItemField}
            </label>
            <select
              id="counter-item-select"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setError(null);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.quantity} {strings.unitsLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="counter-qty-input" className="block text-xs font-semibold text-slate-800 mb-1">
              {strings.qtyChangeLabel}
            </label>
            <input
              id="counter-qty-input"
              type="number"
              min={1}
              max={action === 'sell' ? Math.max(1, selectedItem?.quantity ?? 1) : 1000000}
              required
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-bold text-[#0B2545]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[1, 5, 10, 25, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    numericAmt === preset
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {action === 'sell' ? `-${preset}` : `+${preset}`}
                </button>
              ))}
            </div>
          </div>

          {selectedItem && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-600">
                <span>{strings.currentShelfLabel}</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedItem.quantity} {strings.unitsLabel} ({strings.minPrefix} {selectedItem.minThreshold})
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span>{strings.afterUpdateLabel}</span>
                <span
                  className={`font-mono font-extrabold ${
                    projectedQty < 0
                      ? 'text-red-700'
                      : triggersLowStock
                        ? 'text-amber-700'
                        : 'text-[#15803D]'
                  }`}
                >
                  {Math.max(0, projectedQty)} {strings.unitsLabel}
                </span>
              </div>
              {triggersLowStock && (
                <p className="flex items-center gap-1.5 pt-1 font-semibold text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{strings.lowStockWarningPreview}</span>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {strings.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedItem}
              className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                action === 'sell'
                  ? 'bg-[#0B2545] hover:bg-[#06172E]'
                  : 'bg-[#15803D] hover:bg-[#166534]'
              }`}
            >
              {action === 'sell' ? strings.recordSaleConfirm : strings.addRestockConfirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
