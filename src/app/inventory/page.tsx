'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Download,
  Edit3,
  FileSpreadsheet,
  FileUp,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { BulkImportPanel } from '@/components/inventory/BulkImportPanel';
import { CounterSaleModal } from '@/components/inventory/CounterSaleModal';
import {
  InventoryFormModal,
  type InventoryFormState,
} from '@/components/inventory/InventoryFormModal';
import { formatIndianDate, formatIndianNumber, formatINR, getTodayIsoDate } from '@/lib/format/indian';
import { classifyItemStatus } from '@/lib/triage/engine';
import { UI_STRINGS } from '@/lib/i18n/labels';
import { inventoryItemInputSchema } from '@/lib/validation/inventory';
import type { InventoryItem, InventoryStatus } from '@/lib/types/domain';

const STATUS_BADGE: Record<InventoryStatus, { label: string; tone: BadgeTone }> = {
  normal: { label: 'Healthy', tone: 'emerald' },
  near_expiry: { label: 'Near Expiry', tone: 'warning' },
  expired: { label: 'Expired', tone: 'critical' },
  low_stock: { label: 'Low Stock', tone: 'info' },
  overstock: { label: 'Overstocked', tone: 'navy' },
};

const EMPTY_FORM: InventoryFormState = {
  name: '',
  category: 'Grocery',
  quantity: '10',
  unitPrice: '50',
  expiryOrRestockDate: getTodayIsoDate(),
  dateType: 'expiry',
  minThreshold: '5',
  maxThreshold: '',
  supplier: '',
  description: '',
};

function InventoryContent() {
  const { items, user, language, refreshWorkspace, loadSampleData } = useWorkspace();
  const strings = UI_STRINGS[language];

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InventoryStatus>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'unitPrice' | 'date'>('date');
  const [loadingSample, setLoadingSample] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<InventoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(
    'Amul Butter 500g, 22, 275, 2026-12-03, Dairy & Fresh, 6, expiry\nMaggi Pack, 4, 14, 2026-12-01, Instant Food, 10, restock'
  );
  const [bulkStatus, setBulkStatus] = useState<{
    message: string;
    errors?: Array<{ line: number; raw: string; error: string }>;
  } | null>(null);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    message: string;
    actionUrl?: string;
    actionLabel?: string;
  } | null>(null);
  const [exportingSheets, setExportingSheets] = useState(false);
  const [counterModalOpen, setCounterModalOpen] = useState(false);
  const [counterTargetId, setCounterTargetId] = useState<string | undefined>(undefined);
  const [counterAction, setCounterAction] = useState<'sell' | 'restock'>('sell');
  const [adjustingId, setAdjustingId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return items
      .filter((item) => {
        if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
          return false;
        }
        if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && classifyItemStatus(item) !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'quantity') return a.quantity - b.quantity;
        if (sortBy === 'unitPrice') return b.unitPrice - a.unitPrice;
        return a.expiryOrRestockDate.localeCompare(b.expiryOrRestockDate);
      });
  }, [items, debouncedSearch, categoryFilter, statusFilter, sortBy]);

  function openAddModal() {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(item: InventoryItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
      expiryOrRestockDate: item.expiryOrRestockDate,
      dateType: item.dateType,
      minThreshold: String(item.minThreshold),
      maxThreshold: item.maxThreshold ? String(item.maxThreshold) : '',
      supplier: item.supplier || '',
      description: item.description || '',
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payload = {
      name: form.name,
      category: form.category,
      quantity: form.quantity,
      unitPrice: form.unitPrice,
      expiryOrRestockDate: form.expiryOrRestockDate,
      dateType: form.dateType,
      minThreshold: form.minThreshold,
      maxThreshold: form.maxThreshold ? form.maxThreshold : undefined,
      supplier: form.supplier || undefined,
      description: form.description || undefined,
    };

    // Client-side validation mirror before network call
    const check = inventoryItemInputSchema.safeParse(payload);
    if (!check.success) {
      const firstIssue = check.error.issues[0];
      setFormError(firstIssue?.message || 'Please check your input values.');
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingItem ? `/api/inventory/${editingItem.id}` : '/api/inventory';
      const method = editingItem ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error || 'Failed to save product.');
        return;
      }

      setModalOpen(false);
      setFeedbackBanner({
        type: 'success',
        message: editingItem ? `Updated "${check.data.name}".` : `Added "${check.data.name}" to inventory.`,
      });
      await refreshWorkspace();
    } catch {
      setFormError('Network error while saving item.');
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickAdjust(
    item: InventoryItem,
    action: 'sell' | 'restock',
    amount: number
  ) {
    setAdjustingId(item.id);
    try {
      const res = await fetch(`/api/inventory/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, amount }),
      });
      const data = (await res.json()) as {
        item?: InventoryItem;
        lowStockTriggered?: boolean;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setFeedbackBanner({ type: 'error', message: data.error || 'Could not update quantity.' });
        return;
      }
      const left = data.item.quantity;
      setFeedbackBanner({
        type: 'success',
        message:
          action === 'sell'
            ? language === 'hi'
              ? `"${data.item.name}" की ${amount} यूनिट बिक्री दर्ज — ${left} शेष${data.lowStockTriggered ? ' (कम स्टॉक अलर्ट सक्रिय!)' : ''}`
              : language === 'mr'
                ? `"${data.item.name}" चे ${amount} नग विकले — ${left} शिल्लक${data.lowStockTriggered ? ' (कमी स्टॉक अलर्ट सुरू!)' : ''}`
                : `Sold ${amount} unit(s) of "${data.item.name}" — ${left} left${data.lowStockTriggered ? ' (Low Stock alert triggered!)' : ''}.`
            : language === 'hi'
              ? `"${data.item.name}" में +${amount} यूनिट जोड़े गए (कुल ${left})।`
              : language === 'mr'
                ? `"${data.item.name}" मध्ये +${amount} नग जोडले (एकूण ${left}).`
                : `Restocked +${amount} unit(s) of "${data.item.name}" (${left} in stock).`,
      });
      await refreshWorkspace(false);
    } catch {
      setFeedbackBanner({ type: 'error', message: 'Network error updating stock.' });
    } finally {
      setAdjustingId(null);
    }
  }

  async function handleDelete(item: InventoryItem) {
    const res = await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedbackBanner({ type: 'success', message: `Removed "${item.name}".` });
      await refreshWorkspace();
    } else {
      setFeedbackBanner({ type: 'error', message: 'Could not delete item.' });
    }
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setBulkStatus(null);
    const res = await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bulkText }),
    });
    const data = (await res.json()) as {
      createdCount?: number;
      error?: string;
      rowErrors?: Array<{ line: number; raw: string; error: string }>;
    };

    if (!res.ok) {
      setBulkStatus({
        message: data.error || 'Bulk import failed.',
        errors: data.rowErrors,
      });
      return;
    }

    setBulkStatus({
      message: `Successfully imported ${data.createdCount} item(s).`,
      errors: data.rowErrors,
    });
    await refreshWorkspace();
  }

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkText(reader.result);
        setBulkOpen(true);
      }
    };
    reader.readAsText(file);
  }

  function handleBillScanUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const res = await fetch('/api/inventory/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: reader.result,
            mimeType: file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg',
          }),
        });
        const data = (await res.json()) as { extractedText?: string; message?: string; error?: string };
        if (!res.ok) {
          setFeedbackBanner({ type: 'error', message: data.error || 'Could not scan image.' });
          return;
        }
        if (data.extractedText) {
          setBulkText(data.extractedText);
          setBulkOpen(true);
        }
        if (data.message) {
          setFeedbackBanner({ type: 'success', message: data.message });
        }
      } catch {
        setFeedbackBanner({ type: 'error', message: 'Network error scanning image.' });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleGoogleSheetsExport() {
    setExportingSheets(true);
    setFeedbackBanner(null);
    try {
      const res = await fetch('/api/sheets/export', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        spreadsheetUrl?: string;
        exportedCount?: number;
        error?: string;
        connectUrl?: string;
      };

      if (!res.ok) {
        setFeedbackBanner({
          type: 'error',
          message: data.error || 'Could not export to Google Sheets.',
          actionUrl: data.connectUrl,
          actionLabel: data.connectUrl ? 'Grant Google Sheets Permission' : undefined,
        });
        return;
      }

      setFeedbackBanner({
        type: 'success',
        message: `Exported ${data.exportedCount} records to Google Sheets.`,
        actionUrl: data.spreadsheetUrl,
        actionLabel: 'Open Google Sheet',
      });
      await refreshWorkspace();
    } catch {
      setFeedbackBanner({ type: 'error', message: 'Network error exporting to Google Sheets.' });
    } finally {
      setExportingSheets(false);
    }
  }

  const filteredSummary = useMemo(() => {
    const units = filteredItems.reduce((s, i) => s + i.quantity, 0);
    const val = filteredItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    return { count: filteredItems.length, units, val };
  }, [filteredItems]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
            {strings.inventoryTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-0.5">
            {strings.inventorySubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition shadow-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {strings.addProduct}
          </button>

          <button
            type="button"
            onClick={() => {
              setCounterTargetId(items[0]?.id);
              setCounterAction('sell');
              setCounterModalOpen(true);
            }}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition disabled:opacity-60"
          >
            <ShoppingBag className="w-4 h-4 text-amber-700" aria-hidden="true" />
            {strings.counterSaleBtn}
          </button>

          <button
            type="button"
            onClick={() => setBulkOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            {strings.bulkPaste}
          </button>

          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition cursor-pointer">
            <FileUp className="w-4 h-4" aria-hidden="true" />
            <span>{strings.csvImport}</span>
            <input type="file" accept=".csv,.txt" onChange={handleCsvFileUpload} className="sr-only" />
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-[#15803D] hover:bg-emerald-100 transition cursor-pointer">
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>{strings.scanBill}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBillScanUpload} className="sr-only" />
          </label>

          <a
            href="/api/inventory/export"
            download
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {strings.csvExport}
          </a>

          {items.length < 3 && (
            <button
              type="button"
              disabled={loadingSample}
              onClick={async () => {
                setLoadingSample(true);
                const res = await loadSampleData();
                setLoadingSample(false);
                setFeedbackBanner({
                  type: res.ok ? 'success' : 'error',
                  message: res.message,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {loadingSample ? 'Loading Sample...' : 'Load Sample Data'}
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleGoogleSheetsExport()}
            disabled={exportingSheets}
            title={
              user?.mode === 'demo'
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

      {feedbackBanner && (
        <div
          role={feedbackBanner.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 text-sm ${
            feedbackBanner.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span>{feedbackBanner.message}</span>
          <div className="flex items-center gap-3">
            {feedbackBanner.actionUrl && (
              <a
                href={feedbackBanner.actionUrl}
                target={feedbackBanner.actionUrl.startsWith('http') ? '_blank' : undefined}
                rel={feedbackBanner.actionUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="font-bold underline"
              >
                {feedbackBanner.actionLabel}
              </a>
            )}
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              aria-label="Dismiss message"
              className="p-1 rounded hover:bg-black/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {bulkOpen && (
        <BulkImportPanel
          bulkText={bulkText}
          setBulkText={setBulkText}
          bulkStatus={bulkStatus}
          onClose={() => setBulkOpen(false)}
          onSubmit={handleBulkImport}
        />
      )}

      {/* Search, Filter & Sort Controls + Live Summary Strip */}
      <section
        aria-label="Filter and Sort Inventory"
        className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={strings.searchPlaceholder}
              aria-label="Search inventory items"
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? strings.allCategories : cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | InventoryStatus)}
            aria-label="Filter by stock status"
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            <option value="ALL">{strings.allStatuses}</option>
            <option value="near_expiry">{strings.statusNearExpiry}</option>
            <option value="expired">{strings.statusExpired}</option>
            <option value="low_stock">{strings.statusLowStock}</option>
            <option value="overstock">{strings.statusOverstocked}</option>
            <option value="normal">{strings.statusHealthy}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'quantity' | 'unitPrice' | 'date')}
            aria-label="Sort inventory"
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            <option value="date">{strings.sortByDate}</option>
            <option value="name">{strings.sortByName}</option>
            <option value="quantity">{strings.sortByQty}</option>
            <option value="unitPrice">{strings.sortByPrice}</option>
          </select>
        </div>

        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-sm text-slate-700"
        >
          <span>
            {strings.showingLabel} <strong className="text-[#0B2545]">{filteredSummary.count}</strong>{' '}
            {strings.itemsWord} •{' '}
            <strong className="text-[#0B2545]">{formatIndianNumber(filteredSummary.units)}</strong>{' '}
            {strings.unitsLabel}
          </span>
          <span>
            {strings.filteredStockValue}{' '}
            <strong className="text-[#15803D]">{formatINR(filteredSummary.val, true)}</strong>
          </span>
        </div>
      </section>

      {/* Inventory Table */}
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
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base text-slate-500">
                    {strings.emptyInventoryMsg}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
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
                          <p className="text-xs sm:text-sm text-slate-500">Supplier: {item.supplier}</p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">{item.category}</td>
                      <td className="py-4 px-4">
                        <div className="font-mono">
                          <span className="font-bold text-slate-900">{item.quantity}</span>{' '}
                          <span className="text-xs sm:text-sm text-slate-500">
                            ({strings.minPrefix} {item.minThreshold})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <button
                            type="button"
                            disabled={adjustingId === item.id || item.quantity < 1}
                            onClick={() => void handleQuickAdjust(item, 'sell', 1)}
                            title={`${strings.quickSellTooltip} (-1)`}
                            className="min-h-[32px] min-w-[34px] rounded-md border border-slate-300 bg-slate-50 hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2 py-1 text-xs font-bold text-slate-800 disabled:opacity-40 transition"
                          >
                            −1
                          </button>
                          <button
                            type="button"
                            disabled={adjustingId === item.id || item.quantity < 5}
                            onClick={() => void handleQuickAdjust(item, 'sell', 5)}
                            title={`${strings.quickSellTooltip} (-5)`}
                            className="min-h-[32px] min-w-[34px] rounded-md border border-slate-300 bg-slate-50 hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2 py-1 text-xs font-bold text-slate-800 disabled:opacity-40 transition"
                          >
                            −5
                          </button>
                          <button
                            type="button"
                            disabled={adjustingId === item.id}
                            onClick={() => {
                              setCounterTargetId(item.id);
                              setCounterAction('sell');
                              setCounterModalOpen(true);
                            }}
                            title={strings.counterSaleBtn}
                            className="min-h-[32px] rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-xs font-bold text-amber-950 transition"
                          >
                            −N / +
                          </button>
                          <button
                            type="button"
                            disabled={adjustingId === item.id}
                            onClick={() => void handleQuickAdjust(item, 'restock', 5)}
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
                        <span className="block text-xs text-slate-500 capitalize">
                          {item.dateType}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <Badge tone={badge.tone}>{localizedStatusLabel}</Badge>
                      </td>
                      <td className="py-4 px-5 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B2545]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          aria-label={`Delete ${item.name}`}
                          className="p-2 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700"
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

      <InventoryFormModal
        open={modalOpen}
        editingItem={editingItem}
        form={form}
        setForm={setForm}
        formError={formError}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveItem}
      />

      <CounterSaleModal
        open={counterModalOpen}
        items={items}
        initialItemId={counterTargetId}
        initialAction={counterAction}
        language={language}
        onClose={() => setCounterModalOpen(false)}
        onAdjusted={async ({ item, action, amount, lowStockTriggered }) => {
          setFeedbackBanner({
            type: 'success',
            message:
              action === 'sell'
                ? language === 'hi'
                  ? `"${item.name}" की ${amount} यूनिट बिक्री दर्ज — ${item.quantity} शेष${lowStockTriggered ? ' (कम स्टॉक अलर्ट सक्रिय!)' : ''}`
                  : language === 'mr'
                    ? `"${item.name}" चे ${amount} नग विकले — ${item.quantity} शिल्लक${lowStockTriggered ? ' (कमी स्टॉक अलर्ट सुरू!)' : ''}`
                    : `Sold ${amount} unit(s) of "${item.name}" — ${item.quantity} left${lowStockTriggered ? ' (Low Stock alert triggered!)' : ''}.`
                : language === 'hi'
                  ? `"${item.name}" में +${amount} यूनिट जोड़े गए (कुल ${item.quantity})।`
                  : language === 'mr'
                    ? `"${item.name}" मध्ये +${amount} नग जोडले (एकूण ${item.quantity}).`
                    : `Restocked +${amount} unit(s) of "${item.name}" (${item.quantity} in stock).`,
          });
          await refreshWorkspace(false);
        }}
      />
    </div>
  );
}

export default function InventoryPage() {
  return (
    <AppShell>
      <InventoryContent />
    </AppShell>
  );
}
