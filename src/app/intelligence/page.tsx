'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Layers,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { Badge } from '@/components/ui/Badge';
import { formatIndianDate, formatINR } from '@/lib/format/indian';
import { UI_STRINGS } from '@/lib/i18n/labels';
import {
  localizeBundleCopy,
  localizeClearanceAction,
  localizeClearanceReasons,
  localizePriority,
  localizeRestockExplanation,
} from '@/lib/i18n/localizeRuntime';

function IntelligenceContent() {
  const { triage, items, language, refreshTriage } = useWorkspace();
  const [running, setRunning] = useState(false);
  const strings = UI_STRINGS[language];

  async function handleRunAnalysis() {
    setRunning(true);
    await refreshTriage(true);
    setRunning(false);
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
            {strings.intelligenceTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-0.5">
            {strings.intelligenceSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRunAnalysis()}
          disabled={running || items.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition disabled:opacity-60 shadow-sm"
        >
          <RefreshCw
            className={`w-4 h-4 ${running ? 'animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
          {running ? strings.analyzing : strings.runAnalysis}
        </button>
      </div>

      {/* Transparency Strip: Deterministic vs AI */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl bg-[#EFF4FA] border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
      >
        <div className="flex items-center gap-2 text-[#0B2545]">
          <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
          <span>
            <strong>{strings.exactMathTitle}</strong> {strings.exactMathDesc}
          </span>
        </div>
        <Badge tone={triage?.aiPowered ? 'emerald' : 'navy'}>
          {triage?.aiPowered ? strings.geminiConnected : strings.engineActive}
        </Badge>
      </div>

      {/* 1. Urgent Clearance */}
      <section aria-labelledby="clearance-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="clearance-heading" className="text-lg font-bold text-[#0B2545]">
              {strings.triageClearance} ({triage?.urgentClearance.length ?? 0})
            </h2>
            <p className="text-xs text-slate-600">{strings.clearanceSectionDesc}</p>
          </div>
        </div>

        {!triage || triage.urgentClearance.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            {strings.noClearanceMsg}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {triage.urgentClearance.map((c) => {
              const reasons = localizeClearanceReasons(c, language);
              const actionText = localizeClearanceAction(c, language);
              return (
                <article
                  key={c.itemId}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[#0B2545]">{c.itemName}</h3>
                        <p className="text-xs text-slate-500">
                          {c.category} • {c.quantity} {strings.unitsLabel} • MRP{' '}
                          {formatINR(c.unitPrice)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge
                          tone={
                            c.priority === 'critical'
                              ? 'critical'
                              : c.priority === 'high'
                                ? 'warning'
                                : 'info'
                          }
                        >
                          {localizePriority(c.priority, language).toUpperCase()}
                        </Badge>
                        <span className="text-[11px] font-mono text-slate-500">
                          {formatIndianDate(c.expiryDate)}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                      {reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                      <p className="font-semibold text-[#0B2545]">
                        {strings.recommendedActionLabel} (
                        {c.source === 'ai-enhanced'
                          ? strings.aiInsightSource
                          : strings.ruleEngineSource}
                        ):
                      </p>
                      <p className="text-slate-700">{actionText}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="text-xs">
                      {c.suggestedDiscountPercent > 0 ? (
                        <>
                          <span className="font-bold text-[#15803D]">
                            {strings.suggestOffPrefix} {c.suggestedDiscountPercent}% {strings.offSuffix} (
                            {formatINR(c.discountedPrice)})
                          </span>
                          <span className="block text-slate-500">
                            {strings.estRecoveryLabel} {formatINR(c.estimatedRecoveryValue, true)}
                          </span>
                        </>
                      ) : (
                        <span className="font-bold text-red-700">
                          {strings.quarantineDoNotSell}
                        </span>
                      )}
                    </div>

                    {c.suggestedDiscountPercent > 0 && (
                      <Link
                        href={`/promos?itemId=${encodeURIComponent(c.itemId)}&discount=${c.suggestedDiscountPercent}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#06172E] transition"
                      >
                        <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                        {strings.launchClearancePromo}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Restock Alerts */}
      <section aria-labelledby="restock-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
            <TrendingDown className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="restock-heading" className="text-lg font-bold text-[#0B2545]">
              {strings.triageRestock} ({triage?.restockAlerts.length ?? 0})
            </h2>
            <p className="text-xs text-slate-600">{strings.restockSectionDesc}</p>
          </div>
        </div>

        {!triage || triage.restockAlerts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            {strings.noRestockMsg}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {triage.restockAlerts.map((r) => (
              <article
                key={r.itemId}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-[#0B2545]">{r.itemName}</h3>
                    <p className="text-xs text-slate-500">{r.category}</p>
                  </div>
                  <Badge tone={r.priority === 'critical' ? 'critical' : 'warning'}>
                    {localizePriority(r.priority, language)}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-xs font-medium text-slate-600">{strings.currentCol}</p>
                    <p className="font-bold text-red-700 font-mono">{r.currentQuantity}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-600">{strings.minSafeCol}</p>
                    <p className="font-bold text-slate-800 font-mono">{r.minThreshold}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-600">{strings.reorderCol}</p>
                    <p className="font-bold text-[#15803D] font-mono">+{r.recommendedReorderQty}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600">
                  {localizeRestockExplanation(r, language)}
                </p>
                <p className="text-xs font-semibold text-[#0B2545]">
                  {strings.estReorderBudget} {formatINR(r.estimatedCost)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Smart Bundling */}
      <section aria-labelledby="bundling-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 text-[#15803D] border border-emerald-200">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="bundling-heading" className="text-lg font-bold text-[#0B2545]">
              {strings.triageBundling} ({triage?.smartBundling.length ?? 0})
            </h2>
            <p className="text-xs text-slate-600">{strings.bundlingSectionDesc}</p>
          </div>
        </div>

        {!triage || triage.smartBundling.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
            {strings.noBundlingMsg}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {triage.smartBundling.map((b) => {
              const bundleCopy = localizeBundleCopy(b, language);
              return (
                <article
                  key={b.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base text-[#0B2545]">{b.title}</h3>
                      <Badge tone="emerald">
                        {b.source === 'ai-enhanced' ? (
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> {strings.aiComboBadge}
                          </span>
                        ) : (
                          `${b.discountPercent}% ${strings.offSuffix}`
                        )}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {b.itemNames.map((name) => (
                        <span
                          key={name}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                        >
                          {name}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{bundleCopy.reason}</p>
                    <p className="text-xs font-semibold text-[#15803D]">
                      {bundleCopy.potentialBenefit}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="text-xs">
                      <span className="text-slate-500 line-through mr-2">
                        {formatINR(b.originalTotal)}
                      </span>
                      <span className="text-base font-extrabold text-[#0B2545]">
                        {formatINR(b.suggestedBundlePrice)}
                      </span>
                    </div>

                    <Link
                      href={`/promos?bundleId=${encodeURIComponent(b.id)}&discount=${b.discountPercent}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition"
                    >
                      <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                      {strings.promoteThisBundle}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function IntelligencePage() {
  return (
    <AppShell>
      <IntelligenceContent />
    </AppShell>
  );
}
