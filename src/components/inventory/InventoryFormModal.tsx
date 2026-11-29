'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { InventoryItem } from '@/lib/types/domain';

export interface InventoryFormState {
  name: string;
  category: string;
  quantity: string;
  unitPrice: string;
  expiryOrRestockDate: string;
  dateType: 'expiry' | 'restock';
  minThreshold: string;
  maxThreshold: string;
  supplier: string;
  description: string;
}

interface InventoryFormModalProps {
  open: boolean;
  editingItem: InventoryItem | null;
  form: InventoryFormState;
  setForm: React.Dispatch<React.SetStateAction<InventoryFormState>>;
  formError: string | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function InventoryFormModal({
  open,
  editingItem,
  form,
  setForm,
  formError,
  saving,
  onClose,
  onSubmit,
}: InventoryFormModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-[#0B2545] text-white flex items-center justify-between">
          <h2 id="product-modal-title" className="text-lg font-bold">
            {editingItem ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-800"
            >
              {formError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="item-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name *
              </label>
              <input
                id="item-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Amul Taaza Milk 500ml"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Category *
              </label>
              <input
                id="item-category"
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="item-date-type"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Date Type *
              </label>
              <select
                id="item-date-type"
                value={form.dateType}
                onChange={(e) =>
                  setForm({ ...form, dateType: e.target.value as 'expiry' | 'restock' })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="expiry">Expiry Date</option>
                <option value="restock">Restock Date</option>
              </select>
            </div>

            <div>
              <label htmlFor="item-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity *
              </label>
              <input
                id="item-qty"
                type="number"
                min={0}
                step="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="item-price"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Unit Price (₹ INR) *
              </label>
              <input
                id="item-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="item-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Expiry / Restock Date *
              </label>
              <input
                id="item-date"
                type="date"
                required
                value={form.expiryOrRestockDate}
                onChange={(e) => setForm({ ...form, expiryOrRestockDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="item-min" className="block text-xs font-semibold text-slate-700 mb-1">
                Min Stock Threshold *
              </label>
              <input
                id="item-min"
                type="number"
                min={0}
                required
                value={form.minThreshold}
                onChange={(e) => setForm({ ...form, minThreshold: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="item-supplier"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Supplier (Optional)
              </label>
              <input
                id="item-supplier"
                type="text"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="item-max" className="block text-xs font-semibold text-slate-700 mb-1">
                Overstock Threshold (Optional)
              </label>
              <input
                id="item-max"
                type="number"
                min={0}
                value={form.maxThreshold}
                onChange={(e) => setForm({ ...form, maxThreshold: e.target.value })}
                placeholder="Auto (5x min)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Description / Notes (Optional)
              </label>
              <input
                id="item-desc"
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add to Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
