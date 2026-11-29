'use client';

import React, { memo } from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { formatIndianDate, formatINR } from '@/lib/format/indian';
import type { UIStrings } from '@/lib/i18n/labels';
import { classifyItemStatus } from '@/lib/triage/engine';
import type { InventoryItem, InventoryStatus } from '@/lib/types/domain';

const STATUS_BADGE: Record<InventoryStatus, { tone: BadgeTone }> = {
  normal: { tone: 'emerald' },
  near_expiry: { tone: 'warning' },
  expired: { tone: 'critical' },
  low_stock: { tone: 'info' },
  overstock: { tone: 'navy' },
};

interface InventoryTableProps {
  items: InventoryItem[];
  strings: UIStrings;
  adjustingId: string | null;
  onQuickAdjust: (item: InventoryItem, action: 'sell' | 'restock', amount: number) => void;
  onOpenCounterModal: (itemId: string) => void;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}

export const InventoryTable = memo(function InventoryTable({
  items,
  strings,
  adjustingId,
  onQuickAdjust,
  onOpenCounterModal,
  onEdit,
  onDelete,
}: InventoryTableProps) {
  return (
    <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm sm:text-[15px]">
          <thead>
            <tr className="bg-[#0B2545] text-white text-xs sm:text-sm uppercase tracking-wider">
              <th className="py-4 px-5 font-semibold">{strings.colProduct}</th>
              <th className="py-4 px-4 font-semibold">{strings.colCategory}</th>
              <th className="py-4 px-4 font-semibold">{strings.colQty}</th>
              <th className="py-4 px-4 font-semibold">{strings.colPrice}</th>
              <th className="py-4 px-4 font-semibold">{strings.colDate}</th>
              <th className="py-4 px-4 font-semibold">{strings.colStatus}</th>
              <th className="py-4 px-5 font-semibold text-right">{strings.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-base text-slate-600">
                  {strings.emptyInventoryMsg}
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const status = classifyItemStatus(item);
                const badge = STATUS_BADGE[status];
                const localizedStatusLabel =
                  status === 'normal'
                    ? strings.statusHealthy
                    : status === 'near_expiry'
                      ? strings.statusNearExpiry
                      : status === 'expired'
                        ? strings.statusExpired
                        : status === 'low_stock'
                          ? strings.statusLowStock
                          : strings.statusOverstocked;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-5">
                      <p className="font-bold text-slate-900">{item.name}</p>
                      {item.supplier && (
                        <p className="text-xs sm:text-sm text-slate-600">
                          Supplier: {item.supplier}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-4 text-slate-700 font-medium">{item.category}</td>
                    <td className="py-4 px-4">
                      <div className="font-mono">
                        <span className="font-bold text-slate-900">{item.quantity}</span>{' '}
                        <span className="text-xs sm:text-sm text-slate-600">
                          ({strings.minPrefix} {item.minThreshold})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <button
                          type="button"
                          disabled={adjustingId === item.id || item.quantity < 1}
                          onClick={() => onQuickAdjust(item, 'sell', 1)}
                          title={`${strings.quickSellTooltip} (-1)`}
                          className="min-h-[32px] min-w-[34px] rounded-md border border-slate-300 bg-slate-50 hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2 py-1 text-xs font-bold text-slate-800 disabled:opacity-40 transition"
                        >
                          −1
                        </button>
                        <button
                          type="button"
                          disabled={adjustingId === item.id || item.quantity < 5}
                          onClick={() => onQuickAdjust(item, 'sell', 5)}
                          title={`${strings.quickSellTooltip} (-5)`}
                          className="min-h-[32px] min-w-[34px] rounded-md border border-slate-300 bg-slate-50 hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2 py-1 text-xs font-bold text-slate-800 disabled:opacity-40 transition"
                        >
                          −5
                        </button>
                        <button
                          type="button"
                          disabled={adjustingId === item.id}
                          onClick={() => onOpenCounterModal(item.id)}
                          title={strings.counterSaleBtn}
                          className="min-h-[32px] rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-xs font-bold text-amber-950 transition"
                        >
                          −N / +
                        </button>
                        <button
                          type="button"
                          disabled={adjustingId === item.id}
                          onClick={() => onQuickAdjust(item, 'restock', 5)}
                          title={`${strings.quickRestockTooltip} (+5)`}
                          className="min-h-[32px] min-w-[34px] rounded-md border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800 disabled:opacity-40 transition"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-slate-900">
                      {formatINR(item.unitPrice)}
                    </td>
                    <td className="py-4 px-4 text-slate-700">
                      <span className="font-mono text-sm">
                        {formatIndianDate(item.expiryOrRestockDate)}
                      </span>
                      <span className="block text-xs text-slate-600 capitalize">
                        {item.dateType}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <Badge tone={badge.tone}>{localizedStatusLabel}</Badge>
                    </td>
                    <td className="py-4 px-5 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-[#0B2545]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        aria-label={`Delete ${item.name}`}
                        className="p-2 rounded-lg text-slate-700 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
});
