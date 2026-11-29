'use client';

import React from 'react';
import { BarChart3, Info } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import {
  CategoryValuationChart,
  ExpiryTimelineChart,
  StockHealthSummary,
} from '@/components/charts/RetailCharts';
import { formatIndianNumber, formatINR } from '@/lib/format/indian';
import { UI_STRINGS } from '@/lib/i18n/labels';

function AnalyticsContent() {
  const { metrics, analytics, language } = useWorkspace();
  const strings = UI_STRINGS[language];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
          {strings.analyticsTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-0.5">
          {strings.analyticsSubtitle}
        </p>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            {strings.totalInventoryValue}
          </p>
          <p className="text-2xl font-extrabold text-[#0B2545] mt-1">
            {formatINR(metrics?.totalValuation ?? 0, true)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            {strings.totalUnitsTitle}
          </p>
          <p className="text-2xl font-extrabold text-[#15803D] mt-1">
            {formatIndianNumber(metrics?.totalQuantity ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            {strings.clearanceRecoveryEst}
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {formatINR(metrics?.clearanceOpportunityValue ?? 0, true)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            {strings.activeCategoriesLabel}
          </p>
          <p className="text-2xl font-extrabold text-[#0B2545] mt-1">
            {analytics?.categoryDistribution.length ?? 0}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            {strings.categoryValuationChartTitle}
          </h2>
          <CategoryValuationChart
            data={analytics?.categoryDistribution ?? []}
            language={language}
          />
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B2545]">{strings.expiryHorizonTitle}</h2>
          <ExpiryTimelineChart data={analytics?.expiryBuckets ?? []} language={language} />
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B2545]">{strings.stockLevelDistTitle}</h2>
          <StockHealthSummary data={analytics?.stockHealth ?? []} language={language} />
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B2545]">{strings.categoryBreakdownTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-semibold">{strings.colCategory}</th>
                  <th className="py-2 font-semibold">{strings.colSkus}</th>
                  <th className="py-2 font-semibold">{strings.colUnits}</th>
                  <th className="py-2 font-semibold text-right">{strings.colValuation}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(analytics?.categoryDistribution ?? []).map((row) => (
                  <tr key={row.category}>
                    <td className="py-2.5 font-semibold text-slate-800">{row.category}</td>
                    <td className="py-2.5 font-mono">{row.count}</td>
                    <td className="py-2.5 font-mono">{formatIndianNumber(row.totalUnits)}</td>
                    <td className="py-2.5 font-mono text-right font-semibold text-[#0B2545]">
                      {formatINR(row.valuation)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Honest Data Integrity Disclosure */}
      <div className="rounded-2xl bg-[#EFF4FA] border border-slate-200 p-4 flex items-start gap-3 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>{strings.dataIntegrityTitle}</strong> {strings.dataIntegrityDesc}
        </p>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsContent />
    </AppShell>
  );
}
