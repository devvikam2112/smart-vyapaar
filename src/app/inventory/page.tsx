'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { BulkImportPanel } from '@/components/inventory/BulkImportPanel';
import { CounterSaleModal } from '@/components/inventory/CounterSaleModal';
import {
  InventoryFormModal,
  type InventoryFormState,
} from '@/components/inventory/InventoryFormModal';
import { InventoryTable } from '@/components/inventory/InventoryTable';
import { InventoryToolbar } from '@/components/inventory/InventoryToolbar';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { formatIndianNumber, formatINR, getTodayIsoDate } from '@/lib/format/indian';
import { classifyItemStatus } from '@/lib/triage/engine';
import type { InventoryItem, InventoryStatus } from '@/lib/types/domain';
import { inventoryItemInputSchema } from '@/lib/validation/inventory';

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
  const { items, user, strings, refreshWorkspace, loadSampleData } = useWorkspace();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InventoryStatus>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'unitPrice' | 'date'>('date');
  const [loadingSample, setLoadingSample] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 220);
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
        if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL' && classifyItemStatus(item) !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'quantity') return a.quantity - b.quantity;
        if (sortBy === 'unitPrice') return b.unitPrice - a.unitPrice;
        return a.expiryOrRestockDate.localeCompare(b.expiryOrRestockDate);
      });
  }, [items, debouncedSearch, categoryFilter, statusFilter, sortBy]);

  const filteredSummary = useMemo(() => {
    const units = filteredItems.reduce((s, i) => s + i.quantity, 0);
    const val = filteredItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    return { count: filteredItems.length, units, val };
  }, [filteredItems]);

  const openAddModal = useCallback(() => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((item: InventoryItem) => {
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
  }, []);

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

    const check = inventoryItemInputSchema.safeParse(payload);
    if (!check.success) {
      setFormError(check.error.issues[0]?.message || 'Please check your input values.');
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingItem ? `/api/inventory/${editingItem.id}` : '/api/inventory';
      const res = await fetch(endpoint, {
        method: editingItem ? 'PUT' : 'POST',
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

  const handleQuickAdjust = useCallback(
    async (item: InventoryItem, action: 'sell' | 'restock', amount: number) => {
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
              ? `Sold ${amount} unit(s) of "${data.item.name}" — ${left} left${data.lowStockTriggered ? ' (Low Stock alert triggered!)' : ''}.`
              : `Restocked +${amount} unit(s) of "${data.item.name}" (${left} in stock).`,
        });
        await refreshWorkspace(false);
      } catch {
        setFeedbackBanner({ type: 'error', message: 'Network error updating stock.' });
      } finally {
        setAdjustingId(null);
      }
    },
    [refreshWorkspace]
  );

  const handleDelete = useCallback(
    async (item: InventoryItem) => {
      const res = await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        setFeedbackBanner({ type: 'success', message: `Removed "${item.name}".` });
        await refreshWorkspace();
      } else {
        setFeedbackBanner({ type: 'error', message: 'Could not delete item.' });
      }
    },
    [refreshWorkspace]
  );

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
      setBulkStatus({ message: data.error || 'Bulk import failed.', errors: data.rowErrors });
      return;
    }
    setBulkStatus({ message: `Successfully imported ${data.createdCount} item(s).`, errors: data.rowErrors });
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
            mimeType:
              file.type === 'image/png'
                ? 'image/png'
                : file.type === 'image/webp'
                  ? 'image/webp'
                  : 'image/jpeg',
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
        if (data.message) setFeedbackBanner({ type: 'success', message: data.message });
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

  return (
    <div className="space-y-5">
      <InventoryToolbar
        strings={strings}
        itemCount={items.length}
        isDemoMode={user?.mode === 'demo'}
        exportingSheets={exportingSheets}
        loadingSample={loadingSample}
        onAdd={openAddModal}
        onOpenCounterSale={() => {
          setCounterTargetId(items[0]?.id);
          setCounterModalOpen(true);
        }}
        onToggleBulk={() => setBulkOpen((o) => !o)}
        onCsvUpload={handleCsvFileUpload}
        onBillScanUpload={handleBillScanUpload}
        onLoadSample={async () => {
          setLoadingSample(true);
          const res = await loadSampleData();
          setLoadingSample(false);
          setFeedbackBanner({ type: res.ok ? 'success' : 'error', message: res.message });
        }}
        onSheetsExport={() => void handleGoogleSheetsExport()}
      />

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

      <section
        aria-label="Filter and Sort Inventory"
        className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={strings.searchPlaceholder}
              aria-label="Search inventory items"
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm placeholder:text-slate-600"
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

      <InventoryTable
        items={filteredItems}
        strings={strings}
        adjustingId={adjustingId}
        onQuickAdjust={(item, action, amt) => void handleQuickAdjust(item, action, amt)}
        onOpenCounterModal={(id) => {
          setCounterTargetId(id);
          setCounterModalOpen(true);
        }}
        onEdit={openEditModal}
        onDelete={(item) => void handleDelete(item)}
      />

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
        initialAction="sell"
        onClose={() => setCounterModalOpen(false)}
        onAdjusted={async ({ item, action, amount, lowStockTriggered }) => {
          setFeedbackBanner({
            type: 'success',
            message:
              action === 'sell'
                ? `Sold ${amount} unit(s) of "${item.name}" — ${item.quantity} left${lowStockTriggered ? ' (Low Stock alert triggered!)' : ''}.`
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
