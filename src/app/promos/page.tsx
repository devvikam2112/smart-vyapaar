'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapPin, Megaphone, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { CustomBundleBuilder } from '@/components/promos/CustomBundleBuilder';
import { CounterPosterPreview, type PosterTheme } from '@/components/promos/CounterPosterPreview';
import { PromoOutputsGrid } from '@/components/promos/PromoOutputsGrid';
import { formatINR } from '@/lib/format/indian';
import { LANGUAGE_META, TONE_META, UI_STRINGS } from '@/lib/i18n/labels';
import type {
  GeneratedPromoContent,
  PromoTone,
  SupportedLanguage,
} from '@/lib/types/domain';

function PromoStudioInner() {
  const searchParams = useSearchParams();
  const {
    items,
    triage,
    customBundles,
    profile,
    language: defaultLang,
    refreshWorkspace,
  } = useWorkspace();

  const initialItemId = searchParams.get('itemId') || '';
  const initialBundleId = searchParams.get('bundleId') || '';
  const initialDiscount = Number(searchParams.get('discount') || '20');

  const [targetMode, setTargetMode] = useState<'item' | 'bundle' | 'custom'>(
    initialBundleId ? 'bundle' : 'item'
  );
  const [selectedItemIdOverride, setSelectedItemId] = useState(initialItemId);
  const [selectedBundleIdOverride, setSelectedBundleId] = useState(initialBundleId);

  const [customTitle, setCustomTitle] = useState('');
  const [customItemIds, setCustomItemIds] = useState<string[]>([]);
  const [savingBundle, setSavingBundle] = useState(false);
  const [bundleSavedMsg, setBundleSavedMsg] = useState<string | null>(null);

  const [promotionType, setPromotionType] = useState<
    'clearance' | 'bundle' | 'restock_arrival' | 'festival_offer'
  >(initialBundleId ? 'bundle' : 'clearance');
  const [discountPercent, setDiscountPercent] = useState(
    Number.isFinite(initialDiscount) ? Math.min(90, Math.max(0, initialDiscount)) : 20
  );
  const [promoLangOverride, setPromoLang] = useState<SupportedLanguage | null>(null);
  const [tone, setTone] = useState<PromoTone>('friendly');
  const [includeMapsLink, setIncludeMapsLink] = useState(true);
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('dukaan');

  const [generating, setGenerating] = useState(false);
  const [promo, setPromo] = useState<GeneratedPromoContent | null>(null);
  const [offerPricing, setOfferPricing] = useState<{
    productName: string;
    originalPrice: number;
    discountedPrice: number;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const strings = UI_STRINGS[defaultLang];
  const promoLang = promoLangOverride ?? defaultLang;

  const allBundles = useMemo(() => {
    const saved = customBundles.map((b) => ({
      id: b.id,
      rawTitle: b.title,
      title: `${b.title} (My Bundle)`,
      itemIds: b.itemIds,
      price: b.bundlePrice,
    }));
    const ai = (triage?.smartBundling ?? []).map((b) => ({
      id: b.id,
      rawTitle: b.title,
      title: b.title,
      itemIds: b.itemIds,
      price: b.suggestedBundlePrice,
    }));
    return [...saved, ...ai];
  }, [customBundles, triage]);

  const selectedItemId = selectedItemIdOverride || (!initialBundleId && items[0]?.id) || '';
  const selectedBundleId = selectedBundleIdOverride || allBundles[0]?.id || '';

  function toggleCustomItem(id: string) {
    setBundleSavedMsg(null);
    setCustomItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 6 ? [...prev, id] : prev
    );
  }

  async function runPromoGeneration(opts?: { overrideBundleId?: string }) {
    setGenerating(true);
    setError(null);

    if (targetMode === 'custom' && !opts?.overrideBundleId && customItemIds.length < 2) {
      setGenerating(false);
      setError('Select at least 2 products in Own Bundle before generating.');
      return;
    }

    try {
      const activeBundle = allBundles.find(
        (b) => b.id === (opts?.overrideBundleId || selectedBundleId)
      );
      const payload = opts?.overrideBundleId
        ? {
            bundleId: opts.overrideBundleId,
            bundleItemIds: activeBundle?.itemIds,
            bundleTitle: activeBundle?.rawTitle,
            promotionType: 'bundle',
            discountPercent,
            language: promoLang,
            tone,
            includeMapsLink,
          }
        : targetMode === 'custom'
          ? {
              customItemIds,
              customBundleTitle: customTitle.trim() || undefined,
              promotionType: 'bundle',
              discountPercent,
              language: promoLang,
              tone,
              includeMapsLink,
            }
          : {
              itemId: targetMode === 'item' ? selectedItemId : undefined,
              bundleId: targetMode === 'bundle' ? selectedBundleId : undefined,
              bundleItemIds: targetMode === 'bundle' ? activeBundle?.itemIds : undefined,
              bundleTitle: targetMode === 'bundle' ? activeBundle?.rawTitle : undefined,
              promotionType,
              discountPercent,
              language: promoLang,
              tone,
              includeMapsLink,
            };

      const res = await fetch('/api/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        promo?: GeneratedPromoContent;
        productName?: string;
        originalPrice?: number;
        discountedPrice?: number;
        error?: string;
      };

      if (!res.ok || !data.promo) {
        setError(data.error || 'Could not generate promotion.');
        return;
      }
      setPromo(data.promo);
      setOfferPricing({
        productName: data.productName || data.promo.signboardHeadline,
        originalPrice: data.originalPrice ?? 100,
        discountedPrice: data.discountedPrice ?? 80,
      });
    } catch {
      setError('Network error generating promotion.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveCustomBundle() {
    if (customItemIds.length < 2) {
      setError('Please select at least 2 products to create your custom bundle.');
      return;
    }
    setError(null);
    setSavingBundle(true);
    const pickedNames = items
      .filter((i) => customItemIds.includes(i.id))
      .slice(0, 2)
      .map((p) => p.name.split('(')[0].trim());
    const title = customTitle.trim() || `${pickedNames.join(' + ')} Combo`;

    try {
      const res = await fetch('/api/bundles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, itemIds: customItemIds, discountPercent }),
      });
      const data = (await res.json()) as { bundle?: { id: string; title: string }; error?: string };
      if (!res.ok || !data.bundle) {
        setError(data.error || 'Could not save bundle.');
        return;
      }
      setBundleSavedMsg(`Saved "${data.bundle.title}"! Generating promo...`);
      setSelectedBundleId(data.bundle.id);
      setTargetMode('bundle');
      await refreshWorkspace(false);
      await runPromoGeneration({ overrideBundleId: data.bundle.id });
    } finally {
      setSavingBundle(false);
    }
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  function updatePromoField<K extends keyof GeneratedPromoContent>(
    key: K,
    val: GeneratedPromoContent[K]
  ) {
    if (!promo) return;
    setPromo({ ...promo, [key]: val });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm no-print">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
          {strings.promosTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-0.5">{strings.promosSubtitle}</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPromoGeneration();
          }}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4 h-fit no-print"
        >
          <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            {strings.choosePromoteTitle}
          </h2>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-800">
              {error}
            </p>
          )}
          {bundleSavedMsg && (
            <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
              {bundleSavedMsg}
            </p>
          )}

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1" role="group" aria-label="Promotion target mode">
            <button
              type="button"
              aria-pressed={targetMode === 'item'}
              onClick={() => {
                setTargetMode('item');
                setPromotionType('clearance');
              }}
              className={`rounded-lg py-2 px-2 text-xs font-semibold transition ${
                targetMode === 'item' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-700'
              }`}
            >
              {strings.singleItemTab}
            </button>
            <button
              type="button"
              aria-pressed={targetMode === 'bundle'}
              onClick={() => {
                setTargetMode('bundle');
                setPromotionType('bundle');
              }}
              className={`rounded-lg py-2 px-2 text-xs font-semibold transition ${
                targetMode === 'bundle' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-700'
              }`}
            >
              {strings.storeBundlesTab}
            </button>
            <button
              type="button"
              aria-pressed={targetMode === 'custom'}
              onClick={() => {
                setTargetMode('custom');
                setPromotionType('bundle');
              }}
              className={`rounded-lg py-2 px-2 text-xs font-semibold transition inline-flex items-center justify-center gap-1 ${
                targetMode === 'custom' ? 'bg-[#15803D] text-white shadow-sm' : 'text-slate-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {strings.ownBundleTab}
            </button>
          </div>

          {targetMode === 'item' && (
            <div>
              <label htmlFor="promo-item" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.selectProductLabel}
              </label>
              <select
                id="promo-item"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} (₹{item.unitPrice})
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetMode === 'bundle' && (
            <div>
              <label htmlFor="promo-bundle" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.selectBundleLabel}
              </label>
              <select
                id="promo-bundle"
                value={selectedBundleId}
                onChange={(e) => setSelectedBundleId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
              >
                {allBundles.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({formatINR(b.price)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetMode === 'custom' && (
            <CustomBundleBuilder
              items={items}
              customTitle={customTitle}
              setCustomTitle={setCustomTitle}
              customItemIds={customItemIds}
              toggleCustomItem={toggleCustomItem}
              discountPercent={discountPercent}
              savingBundle={savingBundle}
              onSaveAndGenerate={() => void handleSaveCustomBundle()}
            />
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="promo-type" className="block text-xs font-semibold text-slate-700 mb-1">
                {strings.promoTypeLabel}
              </label>
              <select
                id="promo-type"
                value={promotionType}
                onChange={(e) =>
                  setPromotionType(
                    e.target.value as 'clearance' | 'bundle' | 'restock_arrival' | 'festival_offer'
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="clearance">{strings.promoTypeClearance}</option>
                <option value="bundle">{strings.promoTypeBundle}</option>
                <option value="restock_arrival">{strings.promoTypeRestock}</option>
                <option value="festival_offer">{strings.promoTypeFestival}</option>
              </select>
            </div>

            <div>
              <label htmlFor="promo-tone" className="block text-xs font-semibold text-slate-700 mb-1">
                {strings.marketingToneLabel}
              </label>
              <select
                id="promo-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as PromoTone)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(TONE_META).slice(0, 4) as PromoTone[]).map((t) => (
                  <option key={t} value={t}>
                    {defaultLang === 'hi'
                      ? TONE_META[t].hiLabel
                      : defaultLang === 'mr'
                        ? TONE_META[t].mrLabel
                        : TONE_META[t].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="promo-discount" className="text-xs font-semibold text-slate-700">
                {strings.discountPercentLabel}
              </label>
              <span className="text-sm font-bold text-[#15803D]">
                {discountPercent}% {strings.offSuffix}
              </span>
            </div>
            <input
              id="promo-discount"
              type="range"
              min={5}
              max={70}
              step={5}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value))}
              className="w-full accent-[#15803D]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              {strings.languageFieldLabel}
            </span>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Promotion language">
              {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={promoLang === lang}
                  onClick={() => setPromoLang(lang)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    promoLang === lang
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {LANGUAGE_META[lang].nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#0B2545] cursor-pointer">
            <input
              type="checkbox"
              checked={includeMapsLink}
              onChange={(e) => setIncludeMapsLink(e.target.checked)}
              className="accent-[#15803D] w-4 h-4 shrink-0"
            />
            <MapPin className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
            <span>{strings.includeMapsLabel}</span>
          </label>

          <button
            type="submit"
            disabled={generating || items.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534] transition disabled:opacity-60 shadow-sm"
          >
            {generating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                {strings.generatingPromo}
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {promo ? strings.regeneratePromo : strings.generatePromo}
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5" aria-live="polite">
          {!promo ? (
            <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Megaphone className="w-10 h-10 text-[#15803D] mx-auto" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0B2545]">{strings.promoEmptyTitle}</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">{strings.promoEmptyDesc}</p>
            </div>
          ) : (
            <>
              <CounterPosterPreview
                shopName={profile?.businessName || 'SmartVyapaar Store'}
                shopLocation={profile?.shopLocation || 'Local Store'}
                headline={promo.signboardHeadline || offerPricing?.productName || 'Special Offer'}
                subtext={promo.signboardSubtext}
                discountPercent={discountPercent}
                originalPrice={offerPricing?.originalPrice ?? 100}
                discountedPrice={offerPricing?.discountedPrice ?? 80}
                language={promo.language}
                posterTheme={posterTheme}
                setPosterTheme={setPosterTheme}
              />
              <PromoOutputsGrid
                promo={promo}
                copiedKey={copiedKey}
                onCopy={(k, txt) => void copyText(k, txt)}
                onChangeField={updatePromoField}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PromosPage() {
  return (
    <AppShell>
      <Suspense fallback={<p className="text-sm text-slate-500 p-6">Loading Promo Studio...</p>}>
        <PromoStudioInner />
      </Suspense>
    </AppShell>
  );
}
