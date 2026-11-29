'use client';

import React from 'react';
import { formatINR } from '@/lib/format/indian';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { localizeChartBucket, localizeStockHealthLabel } from '@/lib/i18n/localizeRuntime';
import type { AnalyticsBreakdown } from '@/lib/triage/engine';
import type { SupportedLanguage } from '@/lib/types/domain';

export function CategoryValuationChart({
  data,
}: {
  data: AnalyticsBreakdown['categoryDistribution'];
  language?: SupportedLanguage;
}) {
  const { strings } = useWorkspace();

  if (data.length === 0) {
    return <p className="text-sm text-slate-600 py-6 text-center">{strings.noCategoryData}</p>;
  }

  const maxVal = Math.max(...data.map((d) => d.valuation), 1);

  return (
    <div className="space-y-3" role="region" aria-label="Category-wise inventory valuation chart">
      {data.map((row) => {
        const pct = Math.max(4, Math.round((row.valuation / maxVal) * 100));
        return (
          <div key={row.category} className="space-y-1">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-slate-800">{row.category}</span>
              <span className="font-mono text-slate-700">
                {formatINR(row.valuation, true)}{' '}
                <span className="text-slate-600 font-sans">
                  ({row.totalUnits} {strings.unitsLabel})
                </span>
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0B2545] to-[#15803D] transition-all duration-300"
                style={{ width: `${pct}%` }}
                aria-label={`${row.category}: ${formatINR(row.valuation)}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ExpiryTimelineChart({
  data,
  language = 'en',
}: {
  data: AnalyticsBreakdown['expiryBuckets'];
  language?: SupportedLanguage;
}) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const barColors = [
    'bg-red-700',
    'bg-red-500',
    'bg-amber-500',
    'bg-sky-600',
    'bg-[#15803D]',
  ];

  return (
    <div className="space-y-3" role="region" aria-label="Expiry timeline analysis chart">
      <div className="grid grid-cols-5 gap-2 sm:gap-3 items-end h-40 pt-4">
        {data.map((bucket, idx) => {
          const heightPct = bucket.count === 0 ? 4 : Math.max(12, Math.round((bucket.count / maxCount) * 100));
          const localizedLabel = localizeChartBucket(bucket.label, language);
          return (
            <div key={bucket.label} className="flex flex-col items-center justify-end h-full gap-1.5">
              <span className="text-xs font-bold text-slate-800">{bucket.count}</span>
              <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100 rounded-t-lg overflow-hidden">
                <div
                  className={`w-full rounded-t-lg transition-all duration-300 ${barColors[idx % barColors.length]}`}
                  style={{ height: `${heightPct}%` }}
                  aria-label={`${localizedLabel}: ${bucket.count} items worth ${formatINR(bucket.valuation)}`}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-600 text-center leading-tight">
                {localizedLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StockHealthSummary({
  data,
  language = 'en',
}: {
  data: AnalyticsBreakdown['stockHealth'];
  language?: SupportedLanguage;
}) {
  const { strings } = useWorkspace();
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const colors: Record<string, string> = {
    'Healthy Stock': '#15803D',
    'Near Expiry': '#D97706',
    'Low Stock': '#0284C7',
    Overstocked: '#0B2545',
    Expired: '#DC2626',
  };

  if (total === 0) {
    return <p className="text-sm text-slate-600 py-6 text-center">{strings.addProductsHealth}</p>;
  }

  return (
    <div className="space-y-4" role="region" aria-label="Stock level distribution">
      {/* Stacked accessible bar */}
      <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">
        {data
          .filter((d) => d.count > 0)
          .map((segment) => {
            const localizedStatus = localizeStockHealthLabel(segment.status, language);
            return (
              <div
                key={segment.status}
                style={{
                  width: `${(segment.count / total) * 100}%`,
                  backgroundColor: colors[segment.status] || '#64748B',
                }}
                title={`${localizedStatus}: ${segment.count}`}
              />
            );
          })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {data.map((segment) => {
          const localizedStatus = localizeStockHealthLabel(segment.status, language);
          return (
            <div
              key={segment.status}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 bg-slate-50/70"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: colors[segment.status] || '#64748B' }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-slate-700 truncate">
                  {localizedStatus}
                </span>
              </div>
              <span className="text-xs font-bold text-slate-900 ml-2">{segment.count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
