'use client';

import React from 'react';
import { X } from 'lucide-react';

interface BulkImportPanelProps {
  bulkText: string;
  setBulkText: (val: string) => void;
  bulkStatus: {
    message: string;
    errors?: Array<{ line: number; raw: string; error: string }>;
  } | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function BulkImportPanel({
  bulkText,
  setBulkText,
  bulkStatus,
  onClose,
  onSubmit,
}: BulkImportPanelProps) {
  return (
    <section
      aria-label="Bulk Inventory Import"
      className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#0B2545]">Bulk Text / CSV Entry</h2>
          <p className="text-xs text-slate-600">
            Format per line:{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
              Item Name, Quantity, Unit Price, Date (DD/MM/YYYY or YYYY-MM-DD), Category, Min
              Threshold, expiry|restock
            </code>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close bulk import panel"
          className="p-1.5 rounded-lg hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <label htmlFor="bulk-inventory-text" className="sr-only">
          Structured inventory lines
        </label>
        <textarea
          id="bulk-inventory-text"
          rows={4}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D]"
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] transition"
          >
            Validate &amp; Import Rows
          </button>
        </div>
      </form>

      {bulkStatus && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-2"
        >
          <p className="font-semibold text-slate-900">{bulkStatus.message}</p>
          {bulkStatus.errors && bulkStatus.errors.length > 0 && (
            <ul className="space-y-1 text-red-700">
              {bulkStatus.errors.map((err) => (
                <li key={err.line}>
                  Line {err.line}: {err.error} ({err.raw})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
