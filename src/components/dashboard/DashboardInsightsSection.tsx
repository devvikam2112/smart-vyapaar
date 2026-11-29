'use client';

import React from 'react';
import { CategoryValuationChart, StockHealthSummary } from '@/components/charts/RetailCharts';
import { formatIndianDate } from '@/lib/format/indian';
import { localizeActivitySummary } from '@/lib/i18n/localizeRuntime';
import type { UIStrings } from '@/lib/i18n/types';
import type { AnalyticsBreakdown } from '@/lib/triage/engine';
import type { ActivityLog, SupportedLanguage } from '@/lib/types/domain';

interface DashboardInsightsSectionProps {
  analytics: AnalyticsBreakdown | null;
  activities: ActivityLog[];
  language: SupportedLanguage;
  strings: UIStrings;
}

/**
 * Renders the 3-column lower dashboard insights strip: category valuation,
 * stock health distribution, and recent store activity log.
 */
export function DashboardInsightsSection({
  analytics,
  activities,
  language,
  strings,
}: DashboardInsightsSectionProps) {
  return (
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
          <p className="text-sm text-slate-600">{strings.noRecentActivities}</p>
        ) : (
          <ul className="space-y-3.5">
            {activities.slice(0, 5).map((act) => (
              <li key={act.id} className="text-sm border-l-2 border-[#15803D] pl-3.5 space-y-0.5">
                <p className="font-semibold text-slate-800">
                  {localizeActivitySummary(act.summary, language)}
                </p>
                <p className="text-xs text-slate-600">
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
  );
}
