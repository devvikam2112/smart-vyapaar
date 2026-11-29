'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  Megaphone,
  PackagePlus,
  ShoppingBag,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { Badge } from '@/components/ui/Badge';
import { CounterSaleModal } from '@/components/inventory/CounterSaleModal';
import { formatIndianDate, formatIndianNumber, formatINR } from '@/lib/format/indian';
import { CategoryValuationChart, StockHealthSummary } from '@/components/charts/RetailCharts';
import { UI_STRINGS } from '@/lib/i18n/labels';
import {
  formatPlaybookSummary,
  localizeActivitySummary,
  localizeClearanceReasons,
  localizePriority,
  localizeRestockExplanation,
} from '@/lib/i18n/localizeRuntime';

function DashboardContent() {
  const {
    profile,
    items,
    metrics,
    analytics,
    activities,
    triage,
    language,
    refreshTriage,
    refreshWorkspace,
    loadSampleData,
  } = useWorkspace();
  const [runningAi, setRunningAi] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [counterOpen, setCounterOpen] = useState(false);
  const [saleBanner, setSaleBanner] = useState<string | null>(null);

  const strings = UI_STRINGS[language];

  async function handleRunAiTriage() {
    setRunningAi(true);
    await refreshTriage(true);
    setRunningAi(false);
  }

  async function handleLoadSampleData() {
    setLoadingSample(true);
    const res = await loadSampleData();
    setLoadingSample(false);
    setSaleBanner(res.message);
  }

  const m = metrics ?? {
    totalProducts: 0,
    totalQuantity: 0,
    totalValuation: 0,
    healthyCount: 0,
    expiringCount: 0,
    expiredCount: 0,
    lowStockCount: 0,
    overstockCount: 0,
    clearanceOpportunityValue: 0,
    restockRecommendedCount: 0,
  };

  const healthyCount = m.healthyCount;
  const actionNeededCount = Math.max(0, m.totalProducts - healthyCount);
  const healthScore =
    m.totalProducts > 0
      ? Math.max(
          25,
          Math.min(
            100,
            Math.round(((healthyCount + m.totalProducts * 0.35) / (m.totalProducts * 1.35)) * 100)
          )
        )
      : 100;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
              {strings.dashboardTitle}
            </h1>
            {profile?.taxIdVerified && (
              <Badge tone="emerald">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {profile.gstin ? `GSTIN ${profile.gstin}` : strings.panVerified}
              </Badge>
            )}
          </div>
          <p className="text-sm sm:text-base text-slate-600">
            {profile?.businessName} • {profile?.shopLocation} ({profile?.businessCategory})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {items.length < 3 && (
            <button
              type="button"
              onClick={() => void handleLoadSampleData()}
              disabled={loadingSample}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {loadingSample ? 'Loading Sample Data...' : 'Load Sample Store Data'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCounterOpen(true)}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition disabled:opacity-60"
          >
            <ShoppingBag className="w-4 h-4 text-amber-700" aria-hidden="true" />
            {strings.counterSaleBtn}
          </button>
          <Link
            href="/inventory"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
          >
            <PackagePlus className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            {strings.addProduct}
          </Link>
          <Link
            href="/promos"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06172E] transition"
          >
            <Megaphone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            {strings.generatePromo}
          </Link>
          <button
            type="button"
            onClick={() => void handleRunAiTriage()}
            disabled={runningAi || items.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition disabled:opacity-60 shadow-sm"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {runningAi ? strings.analyzing : strings.runAnalysis}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      {saleBanner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900 flex items-center justify-between gap-2"
        >
          <span>{saleBanner}</span>
          <button
            type="button"
            onClick={() => setSaleBanner(null)}
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            OK
          </button>
        </div>
      )}
      <section aria-label="Key Inventory Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide">
              {strings.kpiTotalProducts}
            </span>
            <Boxes className="w-5 h-5 text-[#0B2545]" aria-hidden="true" />
          </div>
          <p className="text-3xl sm:text-4xl font-extrabold text-[#0B2545]">
            {formatIndianNumber(m.totalProducts)}
          </p>
          <p className="text-sm text-slate-600">
            {formatIndianNumber(m.totalQuantity)} {strings.totalUnitsOnShelf}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide">
              {strings.kpiStockValuation}
            </span>
            <IndianRupee className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="text-3xl sm:text-4xl font-extrabold text-[#15803D]">
            {formatINR(m.totalValuation, true)}
          </p>
          <p className="text-sm text-slate-600">
            {strings.recoveryPotential} {formatINR(m.clearanceOpportunityValue, true)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide">
              {strings.kpiExpiringOverstock}
            </span>
            <Clock className="w-5 h-5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-3xl sm:text-4xl font-extrabold text-amber-700">
            {m.expiringCount + m.overstockCount}
          </p>
          <p className="text-sm text-slate-600">
            {m.expiringCount} {strings.expiringLabel} • {m.overstockCount} {strings.overstockedLabel}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide">
              {strings.kpiRestockAlerts}
            </span>
            <TrendingDown className="w-5 h-5 text-red-600" aria-hidden="true" />
          </div>
          <p className="text-3xl sm:text-4xl font-extrabold text-red-700">{m.lowStockCount}</p>
          <p className="text-sm text-slate-600">
            {m.restockRecommendedCount} {strings.skusBelowThreshold}
          </p>
        </div>
      </section>

      {/* AI Playbook + Store Health Score */}
      {triage && (
        <section
          aria-label="AI Stock Intelligence Summary"
          className="rounded-2xl bg-gradient-to-r from-[#0B2545] to-[#0E3A2F] text-white p-6 shadow-md grid lg:grid-cols-12 gap-5 items-center"
        >
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400" aria-hidden="true" />
              <h2 className="text-lg sm:text-xl font-bold">{strings.playbookTitle}</h2>
              <Badge tone={triage.aiPowered ? 'emerald' : 'navy'}>
                {triage.aiPowered ? strings.geminiAiActive : strings.engineActive}
              </Badge>
            </div>
            <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
              {formatPlaybookSummary(triage, language)}
            </p>
            <div className="grid sm:grid-cols-3 gap-3 pt-1">
              <Link
                href="/promos"
                className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition space-y-1"
              >
                <p className="text-xs font-bold uppercase text-emerald-300">{strings.step1Clearance}</p>
                <p className="text-sm font-semibold text-white">
                  {strings.promotePrefix}{' '}
                  {triage.urgentClearance[0]?.itemName.split('(')[0] || strings.expiringItemsFallback}
                </p>
              </Link>
              <Link
                href="/intelligence"
                className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition space-y-1"
              >
                <p className="text-xs font-bold uppercase text-amber-300">{strings.step2Reorder}</p>
                <p className="text-sm font-semibold text-white">
                  {triage.restockAlerts.length} {strings.supplierOrdersQueued}
                </p>
              </Link>
              <Link
                href="/promos"
                className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition space-y-1"
              >
                <p className="text-xs font-bold uppercase text-sky-300">{strings.step3Bundles}</p>
                <p className="text-sm font-semibold text-white">
                  {triage.smartBundling.length} {strings.readyComboOffers}
                </p>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white/10 border border-white/15 p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                {strings.storeHealthScore}
              </p>
              <p className="text-3xl font-black text-white">{healthScore}%</p>
              <p className="text-xs text-slate-200">
                {healthyCount} {strings.healthySkusLabel} • {actionNeededCount}{' '}
                {strings.needActionLabel}
              </p>
            </div>
            <div className="w-16 h-16 rounded-full border-4 border-emerald-400 flex items-center justify-center font-extrabold text-sm text-emerald-200 shrink-0 text-center px-1">
              {healthScore >= 75 ? strings.healthGood : strings.healthAct}
            </div>
          </div>
        </section>
      )}

      {/* Side-by-Side Clearance & Restock Columns */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0B2545]">{strings.clearanceOpportunities}</h2>
            </div>
            <Link
              href="/intelligence"
              className="text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
            >
              {strings.viewAll} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {!triage || triage.urgentClearance.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">{strings.noUrgentClearance}</p>
          ) : (
            <div className="space-y-3">
              {triage.urgentClearance.slice(0, 4).map((c) => {
                const reasons = localizeClearanceReasons(c, language);
                return (
                  <div
                    key={c.itemId}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-emerald-300 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base text-slate-900">{c.itemName}</span>
                        <Badge tone={c.priority === 'critical' ? 'critical' : 'warning'}>
                          {localizePriority(c.priority, language)}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">{reasons[0]}</p>
                    </div>
                    <Link
                      href={`/promos?itemId=${encodeURIComponent(c.itemId)}&discount=${c.suggestedDiscountPercent}`}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-sm font-semibold text-[#15803D] hover:bg-emerald-100 transition"
                    >
                      <Megaphone className="w-4 h-4" aria-hidden="true" />
                      {c.suggestedDiscountPercent > 0
                        ? `${c.suggestedDiscountPercent}% ${strings.promoOffShort}`
                        : strings.actionLabel}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TrendingDown className="w-5 h-5 text-red-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0B2545]">{strings.restockRecommendations}</h2>
            </div>
            <Link
              href="/intelligence"
              className="text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
            >
              {strings.details} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {!triage || triage.restockAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">{strings.aboveMinThresholds}</p>
          ) : (
            <div className="space-y-3">
              {triage.restockAlerts.slice(0, 4).map((r) => (
                <div
                  key={r.itemId}
                  className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-slate-900">{r.itemName}</span>
                      <Badge tone={r.priority === 'critical' ? 'critical' : 'warning'}>
                        {r.currentQuantity} {strings.leftSuffix}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600">
                      {localizeRestockExplanation(r, language)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-[#0B2545]">
                      +{r.recommendedReorderQty} {strings.unitsLabel}
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      {strings.estPrefix} {formatINR(r.estimatedCost, true)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {triage && triage.smartBundling.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B2545] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  {strings.smartBundlesTitle}
                </h3>
                <Link href="/promos" className="text-xs font-bold text-[#15803D] hover:underline">
                  {strings.buildOwnBundle}
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {triage.smartBundling.slice(0, 2).map((b) => (
                  <Link
                    key={b.id}
                    href={`/promos?bundleId=${encodeURIComponent(b.id)}&discount=${b.discountPercent}`}
                    className="rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 p-3 transition"
                  >
                    <p className="text-sm font-bold text-[#0B2545] truncate">{b.title}</p>
                    <p className="text-xs font-semibold text-[#15803D] mt-0.5">
                      {strings.offerPrefix} {formatINR(b.suggestedBundlePrice)} ({b.discountPercent}%{' '}
                      {strings.offSuffix})
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Visual Summaries + Recent Activities */}
      <div className="grid lg:grid-cols-3 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0B2545]">{strings.categoryValuation}</h2>
          <CategoryValuationChart data={analytics?.categoryDistribution ?? []} language={language} />
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0B2545]">{strings.stockHealth}</h2>
          <StockHealthSummary data={analytics?.stockHealth ?? []} language={language} />
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0B2545]">{strings.recentActivities}</h2>
          {activities.length === 0 ? (
            <p className="text-sm text-slate-500">{strings.noRecentActivities}</p>
          ) : (
            <ul className="space-y-3.5">
              {activities.slice(0, 5).map((act) => (
                <li key={act.id} className="text-sm border-l-2 border-[#15803D] pl-3.5 space-y-0.5">
                  <p className="font-semibold text-slate-800">
                    {localizeActivitySummary(act.summary, language)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatIndianDate(act.timestamp.slice(0, 10))} •{' '}
                    {new Date(act.timestamp).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <CounterSaleModal
        open={counterOpen}
        items={items}
        language={language}
        onClose={() => setCounterOpen(false)}
        onAdjusted={async ({ item, action, amount, lowStockTriggered }) => {
          setSaleBanner(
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
                  : `Restocked +${amount} unit(s) of "${item.name}" (${item.quantity} in stock).`
          );
          await refreshWorkspace(false);
        }}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
