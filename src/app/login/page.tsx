'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, FlaskConical, Lock, Mail, ShieldCheck } from 'lucide-react';
import { SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';
import { useWorkspace } from '@/components/ui/WorkspaceContext';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshWorkspace, logout } = useWorkspace();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pinStep, setPinStep] = useState(false);
  const [securityPin, setSecurityPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState(true);
  const [manualGoogleNotice, setManualGoogleNotice] = useState(false);

  const googleNotice = manualGoogleNotice || searchParams.get('googlePending') === '1';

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

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        requiresPin?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      if (data.requiresPin) {
        setPinStep(true);
        setSecurityPin('');
        return;
      }
      await refreshWorkspace(false);
      router.push('/dashboard');
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyLoginPin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(securityPin.trim())) {
      setError('Enter your 4–6 digit Counter Security PIN.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', pin: securityPin.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Incorrect Security PIN.');
        return;
      }
      await refreshWorkspace(false);
      router.push('/dashboard');
    } catch {
      setError('Network error verifying Security PIN.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemo() {
    setSubmitting(true);
    const res = await fetch('/api/auth/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reset: false }),
    });
    if (res.ok) {
      await refreshWorkspace(false);
      setSubmitting(false);
      router.push('/dashboard');
      return;
    }
    setSubmitting(false);
  }

  function handleGoogleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!googleConfigured) {
      e.preventDefault();
      setManualGoogleNotice(true);
    }
  }

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Link href="/" className="inline-block">
            <SmartVyapaarLogo size="md" showTagline />
          </Link>
          <h1 className="text-2xl font-extrabold text-[#0B2545] pt-2">Sign in to Your Store</h1>
          <p className="text-sm text-slate-600">
            Access your private store inventory, triage alerts, and promotional campaigns.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800 font-medium"
          >
            {error}
          </p>
        )}

        {pinStep ? (
          <form onSubmit={handleVerifyLoginPin} className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>Counter Security PIN is active on this store. Enter your PIN to continue.</span>
            </div>
            <div>
              <label htmlFor="login-pin" className="block text-sm font-semibold text-slate-800 mb-1.5">
                4–6 Digit Counter Security PIN
              </label>
              <input
                id="login-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                required
                value={securityPin}
                onChange={(e) => {
                  setSecurityPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError(null);
                }}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.35em] text-slate-900 placeholder:text-slate-600"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534] transition disabled:opacity-60"
            >
              {submitting ? 'Verifying PIN...' : 'Unlock & Open Store'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                setPinStep(false);
                setSecurityPin('');
                setError(null);
              }}
              className="w-full text-xs font-semibold text-slate-600 hover:text-[#0B2545] transition"
            >
              Use a different store account
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourshop.in"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534] transition disabled:opacity-60"
            >
              {submitting ? 'Signing In...' : 'Sign In to Store'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-3 text-xs font-semibold text-slate-600 uppercase">Or</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <div className="space-y-2.5">
          <a
            href="/api/auth/google"
            onClick={handleGoogleClick}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#0B2545] hover:bg-slate-50 transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </a>

          {googleNotice && (
            <p
              role="status"
              className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950"
            >
              Google Sign-In is not enabled on this server yet. You can create a store account
              with Email &amp; Password below or use <strong>Explore Demo Store</strong> right away!
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleDemo()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition"
          >
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            Explore Demo Store
          </button>
        </div>

        <p className="text-center text-sm text-slate-600">
          New to SmartVyapaar?{' '}
          <Link href="/signup" className="font-bold text-[#15803D] hover:underline">
            Create Store Account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="text-sm font-semibold text-[#0B2545]">Loading sign-in...</div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
