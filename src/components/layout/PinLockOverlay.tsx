'use client';

import React, { useRef, useState } from 'react';
import { Lock, LogOut, Unlock } from 'lucide-react';
import { useFocusTrap } from '@/components/ui/useFocusTrap';

export function PinLockOverlay({
  businessName,
  onUnlocked,
  onLogout,
}: {
  businessName: string;
  onUnlocked: () => Promise<void> | void;
  onLogout: () => Promise<void>;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [pin, setPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusTrap(true, modalRef);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin.trim())) {
      setError('Enter your 4–6 digit Security PIN.');
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', pin: pin.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Incorrect Security PIN.');
        return;
      }
      setPin('');
      await onUnlocked();
    } catch {
      setError('Network error verifying PIN.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="counter-pin-lock-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="max-w-sm w-full rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0B2545] text-white shrink-0">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="counter-pin-lock-title" className="text-lg font-extrabold text-[#0B2545]">
              Counter Terminal Locked
            </h2>
            <p className="text-xs text-slate-600 truncate">{businessName}</p>
          </div>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-800"
            >
              {error}
            </p>
          )}

          <div>
            <label htmlFor="unlock-pin-field" className="block text-xs font-semibold text-slate-800 mb-1">
              Enter 4–6 Digit Security PIN
            </label>
            <input
              id="unlock-pin-field"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.35em]"
            />
          </div>

          <button
            type="submit"
            disabled={verifying}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#166534] transition disabled:opacity-60"
          >
            <Unlock className="w-4 h-4" aria-hidden="true" />
            {verifying ? 'Verifying...' : 'Unlock Store Workspace'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 pt-1"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out cleanly instead
        </button>
      </div>
    </div>
  );
}
