'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { formatINR } from '@/lib/format/indian';
import type { InventoryItem } from '@/lib/types/domain';

interface CustomBundleBuilderProps {
  items: InventoryItem[];
  customTitle: string;
  setCustomTitle: (val: string) => void;
  customItemIds: string[];
  toggleCustomItem: (id: string) => void;
  discountPercent: number;
  savingBundle: boolean;
  onSaveAndGenerate: () => void;
}

export function CustomBundleBuilder({
  items,
  customTitle,
  setCustomTitle,
  customItemIds,
  toggleCustomItem,
  discountPercent,
  savingBundle,
  onSaveAndGenerate,
}: CustomBundleBuilderProps) {
  const picked = items.filter((i) => customItemIds.includes(i.id));
  const total = Math.round(picked.reduce((s, i) => s + i.unitPrice, 0) * 100) / 100;
  const offer = Math.max(1, Math.round(total * (1 - discountPercent / 100)));
  const savings = Math.max(0, total - offer);

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
      <div>
        <label htmlFor="custom-bundle-name" className="block text-xs font-bold text-[#0B2545] mb-1">
          Your Custom Bundle Name
        </label>
        <input
          id="custom-bundle-name"
          type="text"
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder="e.g., Weekend Breakfast Combo"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-bold text-[#0B2545]">
          Pick 2–6 Products from Inventory ({customItemIds.length} selected)
        </span>
        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
          {items.map((item) => {
            const checked = customItemIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition ${
                  checked
                    ? 'bg-emerald-100/70 border-[#15803D] font-semibold text-[#0B2545]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCustomItem(item.id)}
                    className="accent-[#15803D] w-4 h-4 shrink-0"
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono shrink-0">{formatINR(item.unitPrice)}</span>
              </label>
            );
          })}
        </div>
      </div>

      {picked.length >= 2 && (
        <div className="rounded-lg bg-white border border-emerald-200 p-3 text-xs flex items-center justify-between gap-2">
          <div>
            <span className="text-slate-600">MRP {formatINR(total)}</span>
            <span className="block font-bold text-[#15803D]">
              Offer: {formatINR(offer)} (Save {formatINR(savings)})
            </span>
          </div>
          <button
            type="button"
            onClick={onSaveAndGenerate}
            disabled={savingBundle}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0B2545] px-3 py-2 text-xs font-semibold text-white hover:bg-[#06172E] transition"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            {savingBundle ? 'Saving...' : 'Save & Generate'}
          </button>
        </div>
      )}
    </div>
  );
}
