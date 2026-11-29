'use client';

import React from 'react';
import {
  Camera,
  Download,
  FileSpreadsheet,
  FileUp,
  Plus,
  ShoppingBag,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { UIStrings } from '@/lib/i18n/labels';

interface InventoryToolbarProps {
  strings: UIStrings;
  itemCount: number;
  isDemoMode: boolean;
  exportingSheets: boolean;
  loadingSample: boolean;
  onAdd: () => void;
  onOpenCounterSale: () => void;
  onToggleBulk: () => void;
  onCsvUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBillScanUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLoadSample: () => void;
  onSheetsExport: () => void;
}

export function InventoryToolbar({
  strings,
  itemCount,
  isDemoMode,
  exportingSheets,
  loadingSample,
  onAdd,
  onOpenCounterSale,
  onToggleBulk,
  onCsvUpload,
  onBillScanUpload,
  onLoadSample,
  onSheetsExport,
}: InventoryToolbarProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
          {strings.inventoryTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-0.5">{strings.inventorySubtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition shadow-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {strings.addProduct}
        </button>

        <button
          type="button"
          onClick={onOpenCounterSale}
          disabled={itemCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-sm font-semibold text-amber-950 hover:bg-amber-100 transition disabled:opacity-60"
        >
          <ShoppingBag className="w-4 h-4 text-amber-700" aria-hidden="true" />
          {strings.counterSaleBtn}
        </button>

        <button
          type="button"
          onClick={onToggleBulk}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          {strings.bulkPaste}
        </button>

        <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition cursor-pointer">
          <FileUp className="w-4 h-4" aria-hidden="true" />
          <span>{strings.csvImport}</span>
          <input type="file" accept=".csv,.txt" onChange={onCsvUpload} className="sr-only" />
        </label>

        <label className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer">
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>{strings.scanBill}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onBillScanUpload}
            className="sr-only"
          />
        </label>

        <a
          href="/api/inventory/export"
          download
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {strings.csvExport}
        </a>

        {itemCount < 3 && (
          <button
            type="button"
            disabled={loadingSample}
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {loadingSample ? 'Loading Sample...' : 'Load Sample Data'}
          </button>
        )}

        <button
          type="button"
          onClick={onSheetsExport}
          disabled={exportingSheets}
          title={
            isDemoMode
              ? 'Requires Google Sign-In'
              : 'Export inventory to a formatted Google Sheet'
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06172E] transition disabled:opacity-60"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          {exportingSheets ? strings.exportingLabel : strings.googleSheets}
        </button>
      </div>
    </div>
  );
}
