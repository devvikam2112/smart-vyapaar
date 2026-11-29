'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  FileSpreadsheet,
  MapPin,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { SecurityPinCard } from '@/components/settings/SecurityPinCard';
import { Badge } from '@/components/ui/Badge';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import type { BusinessCategory, MerchantProfile, SupportedLanguage } from '@/lib/types/domain';
import type { TaxVerificationResult } from '@/lib/validation/taxId';

const BUSINESS_CATEGORIES: BusinessCategory[] = [
  'Grocery & Kirana',
  'Medical & Pharmacy',
  'Bakery & Dairy',
  'Clothing & Boutique',
  'General Store',
  'Stationery & Books',
  'Other Retail',
];

function SettingsContentInner({ profile }: { profile: MerchantProfile | null }) {
  const { user, capabilities, strings, refreshWorkspace } = useWorkspace();

  const [businessName, setBusinessName] = useState(profile?.businessName || '');
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>(
    profile?.businessCategory || 'Grocery & Kirana'
  );
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [shopLocation, setShopLocation] = useState(profile?.shopLocation || '');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(
    profile?.preferredLanguage || 'en'
  );
  const [phone, setPhone] = useState(profile?.phone || '');

  const [taxIdType, setTaxIdType] = useState<'gstin' | 'pan' | 'none'>(
    profile?.taxIdType || (profile?.gstin ? 'gstin' : profile?.pan ? 'pan' : 'gstin')
  );
  const [gstin, setGstin] = useState(profile?.gstin || '');
  const [pan, setPan] = useState(profile?.pan || '');
  const [verifyingTax, setVerifyingTax] = useState(false);
  const [taxResult, setTaxResult] = useState<TaxVerificationResult | null>(
    profile?.taxIdDetails
      ? {
          valid: Boolean(profile.taxIdVerified),
          type: profile.taxIdType === 'gstin' ? 'gstin' : 'pan',
          normalized: (profile.gstin || profile.pan || '').toUpperCase(),
          message: profile.taxIdDetails,
        }
      : null
  );

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function handleVerifyTax() {
    if (taxIdType === 'none') return;
    const value = taxIdType === 'gstin' ? gstin : pan;
    if (!value.trim()) return;

    setVerifyingTax(true);
    try {
      const res = await fetch('/api/verify/tax-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: taxIdType, value }),
      });
      const data = (await res.json()) as { verification?: TaxVerificationResult };
      if (data.verification) setTaxResult(data.verification);
    } finally {
      setVerifyingTax(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/merchant', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          businessCategory,
          ownerName,
          shopLocation,
          preferredLanguage,
          currency: 'INR',
          phone: phone || undefined,
          taxIdType,
          gstin: taxIdType === 'gstin' ? gstin : undefined,
          pan: taxIdType === 'pan' ? pan : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMessage({ type: 'error', text: data.error || 'Could not update profile.' });
        return;
      }
      setStatusMessage({ type: 'success', text: 'Store profile & verification saved.' });
      await refreshWorkspace();
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error saving store profile.' });
    } finally {
      setSaving(false);
    }
  }

  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${businessName} ${shopLocation}`.trim()
  )}`;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
          {strings.settingsTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-0.5">
          {strings.settingsSubtitle}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Business Onboarding & Tax Verification Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0B2545]">{strings.storeDetailsTitle}</h2>
            {profile?.taxIdVerified && (
              <Badge tone="emerald">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {strings.taxIdVerifiedBadge}
              </Badge>
            )}
          </div>

          {statusMessage && (
            <div
              role={statusMessage.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl border p-3.5 text-sm font-medium ${
                statusMessage.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="biz-name" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.bizNameLabel}
              </label>
              <input
                id="biz-name"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="biz-category" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.storeCatLabel}
              </label>
              <select
                id="biz-category"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value as BusinessCategory)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="owner-name" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.ownerNameLabel}
              </label>
              <input
                id="owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="shop-location" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.shopLocationLabel}
              </label>
              <input
                id="shop-location"
                type="text"
                required
                value={shopLocation}
                onChange={(e) => setShopLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="shop-phone" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.phoneLabel}
              </label>
              <input
                id="shop-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pref-lang" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.prefLangLabel}
              </label>
              <select
                id="pref-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </div>

            <div>
              <label htmlFor="currency-field" className="block text-sm font-semibold text-slate-800 mb-1">
                {strings.storeCurrencyLabel}
              </label>
              <input
                id="currency-field"
                type="text"
                value="INR (₹ Indian Rupee)"
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>
          </div>

          {/* GSTIN / PAN Verification Section */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#0B2545] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                {strings.gstinPanCheckTitle}
              </span>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setTaxIdType('gstin');
                    setTaxResult(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    taxIdType === 'gstin' ? 'bg-[#0B2545] text-white' : 'text-slate-700'
                  }`}
                >
                  GSTIN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTaxIdType('pan');
                    setTaxResult(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    taxIdType === 'pan' ? 'bg-[#0B2545] text-white' : 'text-slate-700'
                  }`}
                >
                  {strings.panCardBtn}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="tax-id-input" className="sr-only">
                Enter GSTIN or PAN number
              </label>
              <input
                id="tax-id-input"
                type="text"
                value={taxIdType === 'gstin' ? gstin : pan}
                onChange={(e) => {
                  const v = e.target.value.toUpperCase();
                  if (taxIdType === 'gstin') setGstin(v);
                  else setPan(v);
                  setTaxResult(null);
                }}
                placeholder={
                  taxIdType === 'gstin'
                    ? '15-char GSTIN (e.g., 27AABCU9603R1ZN)'
                    : '10-char PAN (e.g., AABPS4821K)'
                }
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase bg-white"
              />
              <button
                type="button"
                onClick={() => void handleVerifyTax()}
                disabled={verifyingTax}
                className="rounded-xl bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white hover:bg-[#06172E] transition"
              >
                {verifyingTax ? strings.checkingBtn : strings.checkValidityBtn}
              </button>
            </div>

            {taxResult && (
              <div
                role="status"
                className={`rounded-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                  taxResult.valid
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {taxResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                )}
                <span>{taxResult.message}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <a
              href={mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:underline"
            >
              <MapPin className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              {strings.viewShopMaps}
            </a>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {saving ? strings.savingBtn : strings.saveStoreProfile}
            </button>
          </div>
        </form>

        {/* Clean Merchant-Facing Account & Service Cards */}
        <div className="lg:col-span-5 space-y-4">
          <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
                <Store className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                {strings.merchantAccountTitle}
              </h2>
              <Badge tone={user?.mode === 'demo' ? 'warning' : 'emerald'}>
                {user?.mode === 'google'
                  ? strings.accountGoogle
                  : user?.mode === 'local'
                    ? strings.verifiedStoreBadge
                    : strings.demoPreviewBadge}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {user?.mode === 'demo'
                ? strings.demoPreviewDesc
                : `${user?.email} • ${strings.verifiedStoreBadge}`}
            </p>
            {user?.mode === 'demo' && (
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition"
                >
                  {strings.createStoreAccount}
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 transition"
                >
                  {strings.signInBtn}
                </Link>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                {strings.sheetsBackupTitle}
              </h2>
              <Badge tone={user?.sheetsConnected ? 'emerald' : 'neutral'}>
                {user?.sheetsConnected ? strings.connectedBadge : strings.optionalBadge}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{strings.sheetsBackupDesc}</p>
            {user?.lastSheetUrl && (
              <a
                href={user.lastSheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {strings.googleSheets}
              </a>
            )}
            {capabilities.googleOAuthConfigured ? (
              <div>
                <a
                  href="/api/auth/google?scope=sheets&next=/settings"
                  className="inline-flex items-center justify-center rounded-xl border border-[#0B2545] px-4 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 transition"
                >
                  {strings.googleSheets}
                </a>
              </div>
            ) : (
              <p className="text-xs text-slate-600">{strings.csvExportSettingsHint}</p>
            )}
          </section>

          <SecurityPinCard />

          <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                {strings.assistantCardTitle}
              </h2>
              <Badge tone="emerald">{strings.activeBadge}</Badge>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{strings.assistantCardDesc}</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function SettingsContent() {
  const { profile } = useWorkspace();
  return <SettingsContentInner key={profile?.updatedAt ?? 'loading'} profile={profile} />;
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsContent />
    </AppShell>
  );
}
