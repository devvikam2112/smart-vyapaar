'use client';

import React, { useState } from 'react';
import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useWorkspace } from '@/components/ui/WorkspaceContext';

export function SecurityPinCard() {
  const { hasSecurityPin, setPinStatus, lockCounter } = useWorkspace();
  const [pinInput, setPinInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function handlePinSubmit(action: 'set' | 'remove') {
    if (!/^\d{4,6}$/.test(pinInput.trim())) {
      setFeedback({ type: 'error', text: 'Enter a 4 to 6 digit numeric PIN.' });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, pin: pinInput.trim() }),
      });
      const data = (await res.json()) as {
        hasPin?: boolean;
        locked?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Could not update Security PIN.' });
        return;
      }
      setPinStatus(Boolean(data.hasPin), Boolean(data.locked));
      setPinInput('');
      setFeedback({
        type: 'success',
        text:
          action === 'set'
            ? 'Counter Security PIN enabled cleanly (hashed with scrypt).'
            : 'Counter Security PIN disabled.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Network error updating Security PIN.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          Counter Security PIN Lock
        </h2>
        <Badge tone={hasSecurityPin ? 'emerald' : 'navy'}>
          {hasSecurityPin ? 'PIN Enabled' : 'Optional'}
        </Badge>
      </div>

      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
        Requires this 4–6 digit PIN on every Store Sign-In, Lock Terminal click, and 15-minute
        unlock renewal (salted scrypt + HMAC cookie).
      </p>

      {feedback && (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="space-y-2.5">
        <label htmlFor="security-pin-input" className="block text-xs font-semibold text-slate-700">
          {hasSecurityPin ? 'Enter current PIN to disable' : 'Set a 4–6 digit Security PIN'}
        </label>
        <input
          id="security-pin-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="4–6 digit PIN"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono tracking-widest"
        />

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!hasSecurityPin ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePinSubmit('set')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Enable Security PIN
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void lockCounter()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#06172E] transition"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Lock Counter Now
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePinSubmit('remove')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 transition disabled:opacity-60"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                Disable PIN
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
