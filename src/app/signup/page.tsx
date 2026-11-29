'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import type { BusinessCategory } from '@/lib/types/domain';
import type { TaxVerificationResult } from '@/lib/validation/taxId';

const CATEGORIES: BusinessCategory[] = [
  'Grocery & Kirana',
  'Medical & Pharmacy',
  'Bakery & Dairy',
  'Clothing & Boutique',
  'General Store',
  'Stationery & Books',
  'Other Retail',
];

export default function SignupPage() {
  const router = useRouter();
  const { refreshWorkspace } = useWorkspace();
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>('Grocery & Kirana');
  const [shopLocation, setShopLocation] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [taxIdType, setTaxIdType] = useState<'gstin' | 'pan'>('gstin');
  const [taxIdValue, setTaxIdValue] = useState('');

  const [verifyingTax, setVerifyingTax] = useState(false);
  const [taxCheck, setTaxCheck] = useState<TaxVerificationResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState(true);
  const [googleNotice, setGoogleNotice] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: { capabilities?: { googleOAuthConfigured?: boolean } }) => {
        if (d.capabilities && d.capabilities.googleOAuthConfigured === false) {
          setGoogleConfigured(false);
        }
      })
      .catch(() => undefined);
  }, []);

  async function handleVerifyTaxId() {
    if (!taxIdValue.trim()) return;
    setVerifyingTax(true);
    setTaxCheck(null);
    try {
      const res = await fetch('/api/verify/tax-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: taxIdType, value: taxIdValue }),
      });
      const data = (await res.json()) as { verification?: TaxVerificationResult };
      if (data.verification) setTaxCheck(data.verification);
    } finally {
      setVerifyingTax(false);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName,
          businessName,
          businessCategory,
          shopLocation,
          email,
          password,
          taxIdType,
          taxIdValue,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      await refreshWorkspace(false);
      router.push('/dashboard');
    } catch {
      setError('Network error during registration.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-xl w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Link href="/" className="inline-block">
            <SmartVyapaarLogo size="md" showTagline />
          </Link>
          <h1 className="text-2xl font-extrabold text-[#0B2545] pt-2">
            Register Your Retail Store
          </h1>
          <p className="text-sm text-slate-600">
            Create your SmartVyapaar merchant account with instant GSTIN or PAN verification.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800 font-medium">
            {error}
          </p>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="su-owner" className="block text-sm font-semibold text-slate-800 mb-1">
                Owner Name *
              </label>
              <input
                id="su-owner"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., Suresh Patil"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="su-shop" className="block text-sm font-semibold text-slate-800 mb-1">
                Shop / Business Name *
              </label>
              <input
                id="su-shop"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Mahalaxmi Supermart"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="su-cat" className="block text-sm font-semibold text-slate-800 mb-1">
                Store Category *
              </label>
              <select
                id="su-cat"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value as BusinessCategory)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="su-loc" className="block text-sm font-semibold text-slate-800 mb-1">
                Shop Area / City *
              </label>
              <input
                id="su-loc"
                type="text"
                required
                value={shopLocation}
                onChange={(e) => setShopLocation(e.target.value)}
                placeholder="e.g., Kothrud, Pune"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="su-email" className="block text-sm font-semibold text-slate-800 mb-1">
                Email Address *
              </label>
              <input
                id="su-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourshop.in"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="su-pass" className="block text-sm font-semibold text-slate-800 mb-1">
                Password (min 8 chars) *
              </label>
              <input
                id="su-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* GSTIN / PAN Verification Box */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                <span className="text-sm font-bold text-[#0B2545]">
                  Business Verification (GSTIN or PAN) *
                </span>
              </div>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setTaxIdType('gstin');
                    setTaxCheck(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    taxIdType === 'gstin' ? 'bg-[#0B2545] text-white' : 'text-slate-700'
                  }`}
                >
                  I have GSTIN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTaxIdType('pan');
                    setTaxCheck(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    taxIdType === 'pan' ? 'bg-[#0B2545] text-white' : 'text-slate-700'
                  }`}
                >
                  Use PAN Card
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="su-taxid" className="sr-only">
                {taxIdType === 'gstin' ? '15-character GSTIN' : '10-character PAN'}
              </label>
              <input
                id="su-taxid"
                type="text"
                required
                value={taxIdValue}
                onChange={(e) => {
                  setTaxIdValue(e.target.value.toUpperCase());
                  setTaxCheck(null);
                }}
                placeholder={
                  taxIdType === 'gstin'
                    ? '15-digit GSTIN (e.g., 27AABCU9603R1ZN)'
                    : '10-char PAN (e.g., AABCU9603R)'
                }
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase bg-white"
              />
              <button
                type="button"
                onClick={() => void handleVerifyTaxId()}
                disabled={verifyingTax || !taxIdValue.trim()}
                className="rounded-xl bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white hover:bg-[#06172E] transition disabled:opacity-50"
              >
                {verifyingTax ? 'Checking...' : 'Verify Now'}
              </button>
            </div>

            {taxCheck && (
              <div
                role="status"
                className={`rounded-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                  taxCheck.valid
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {taxCheck.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                )}
                <span>{taxCheck.message}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534] transition disabled:opacity-60"
          >
            {submitting ? 'Creating Store Account...' : 'Create Account & Open Dashboard'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="space-y-2.5 pt-1">
          <a
            href="/api/auth/google"
            onClick={(e) => {
              if (!googleConfigured) {
                e.preventDefault();
                setGoogleNotice(true);
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#0B2545] hover:bg-slate-50 transition"
          >
            Continue with Google
          </a>
          {googleNotice && (
            <p role="status" className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              Google Sign-In is not enabled on this local preview server yet — use the store
              registration form above to create your account immediately!
            </p>
          )}
        </div>

        <p className="text-center text-sm text-slate-600">
          Already have a store account?{' '}
          <Link href="/login" className="font-bold text-[#15803D] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}
