'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FlaskConical, Search } from 'lucide-react';
import { useWorkspace } from '@/components/ui/WorkspaceContext';

/**
 * Compact interactive hero & demo-launch islands so `/` renders mostly via SSR.
 */
export function ExploreDemoButton({
  targetPath = '/dashboard',
  label = 'Explore Demo',
  className,
  iconClassName = 'w-4 h-4 text-emerald-300',
}: {
  targetPath?: string;
  label?: string;
  className: string;
  iconClassName?: string;
}) {
  const router = useRouter();
  const { refreshWorkspace } = useWorkspace();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: false }),
      });
      if (res.ok) {
        await refreshWorkspace(false);
        router.push(targetPath);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" disabled={busy} onClick={() => void handleClick()} className={className}>
      <FlaskConical className={iconClassName} aria-hidden="true" />
      {busy ? 'Opening...' : label}
    </button>
  );
}

export function HeroQuickExploreForm() {
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState('');
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function handleQuickExplore(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.toLowerCase();
    const targetPath = /(promo|poster|whatsapp|bundle|combo|hindi|marathi)/i.test(q)
      ? '/promos'
      : /(expir|triage|restock|alert|clear)/i.test(q)
        ? '/intelligence'
        : /(analytics|chart|valuation)/i.test(q)
          ? '/analytics'
          : '/inventory';

    setLaunchingDemo(true);
    setDemoError(null);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: false }),
      });
      if (!res.ok) {
        setDemoError('Could not launch demo workspace. Please try again.');
        return;
      }
      router.push(targetPath);
    } catch {
      setDemoError('Network error while launching demo workspace.');
    } finally {
      setLaunchingDemo(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <form
        onSubmit={handleQuickExplore}
        className="max-w-xl rounded-full bg-white border-2 border-emerald-200 p-1.5 pl-4 shadow-md flex items-center gap-2 focus-within:border-[#15803D] transition"
      >
        <Search className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
        <label htmlFor="hero-quick-search" className="sr-only">
          Search a retail workflow or sample inventory flow
        </label>
        <input
          id="hero-quick-search"
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Try: expiring milk, restock alerts, Hindi WhatsApp promo..."
          className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-600 focus:outline-none min-w-0"
        />
        <button
          type="submit"
          disabled={launchingDemo}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#166534] transition shrink-0"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          {launchingDemo ? 'Opening...' : 'Explore'}
        </button>
      </form>
      {demoError && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-sm text-red-800">
          {demoError}
        </p>
      )}
    </div>
  );
}
