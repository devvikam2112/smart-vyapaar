'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FlaskConical, Store } from 'lucide-react';
import { SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';

export default function AuthSetupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function launchDemo() {
    setLoading(true);
    const res = await fetch('/api/auth/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reset: false }),
    });
    setLoading(false);
    if (res.ok) router.push('/dashboard');
  }

  return (
    <main id="main-content" className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 space-y-6">
        <SmartVyapaarLogo size="md" showTagline />
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#0B2545]">
            Sign In to Your SmartVyapaar Store
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Google quick sign-in is being activated for this server. Meanwhile, you can sign in or
            create a free store account with your email, or explore the full demo store right away.
          </p>
        </div>

        <div className="space-y-3">
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 py-3 text-sm font-semibold text-white hover:bg-[#06172E] transition"
          >
            <Store className="w-4 h-4" aria-hidden="true" />
            Sign In / Create Store Account
          </Link>
          <button
            type="button"
            onClick={() => void launchDemo()}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition"
          >
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Launching...' : 'Explore Full Demo Store'}
          </button>
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
