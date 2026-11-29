import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  buildCookieOptions,
  PIN_UNLOCK_COOKIE_NAME,
  signPinUnlockToken,
  verifyPinUnlockToken,
} from '@/lib/auth/session';
import {
  getMerchantWorkspace,
  updateWorkspaceSecurityPin,
  verifyWorkspaceSecurityPin,
} from '@/lib/db/repository';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';

const pinActionSchema = z
  .object({
    action: z.enum(['set', 'verify', 'remove', 'lock']),
    pin: z
      .string()
      .trim()
      .regex(/^\d{4,6}$/, 'Enter a 4 to 6 digit numeric Security PIN.')
      .optional(),
  })
  .superRefine((d, ctx) => {
    if (d.action !== 'lock' && !d.pin) {
      ctx.addIssue({
        code: 'custom',
        path: ['pin'],
        message: 'Security PIN (4–6 digits) is required.',
      });
    }
  });

export async function GET(request: Request) {
  const guard = await requireApiSession(request, 60, { allowWhenPinLocked: true });
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const hasPin = Boolean(workspace.pinHash);
  const cookieStore = await cookies();
  const unlocked = hasPin
    ? verifyPinUnlockToken(cookieStore.get(PIN_UNLOCK_COOKIE_NAME)?.value, session.id)
    : true;

  return NextResponse.json({ hasPin, locked: hasPin && !unlocked });
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 30, { allowWhenPinLocked: true });
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = pinActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid PIN request.' },
      { status: 400 }
    );
  }

  const { action, pin } = parsed.data;

  if (action === 'lock') {
    const res = NextResponse.json({ ok: true, locked: true });
    res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
    return res;
  }

  // Brute-force protection strictly on PIN verification & changes
  const pinRate = checkRateLimit(
    `pin:${getClientIdentifier(request, session.id)}`,
    6,
    60_000
  );
  if (!pinRate.allowed) {
    return NextResponse.json(
      { error: 'Too many PIN attempts. Please wait a minute before trying again.' },
      { status: 429, headers: { 'Retry-After': String(pinRate.retryAfterSeconds) } }
    );
  }

  if (action === 'set' && pin) {
    const existing = await getMerchantWorkspace(session.mode, session.id);
    if (existing.pinHash) {
      return NextResponse.json(
        { error: 'Security PIN is already enabled. Verify and remove the existing PIN first.' },
        { status: 409 }
      );
    }
    await updateWorkspaceSecurityPin(session.mode, session.id, pin);
    const res = NextResponse.json({ ok: true, hasPin: true, locked: false });
    res.cookies.set(
      PIN_UNLOCK_COOKIE_NAME,
      signPinUnlockToken(session.id),
      buildCookieOptions(60 * 15, request)
    );
    return res;
  }

  if (action === 'verify' && pin) {
    const check = await verifyWorkspaceSecurityPin(session.mode, session.id, pin);
    if (!check.valid) {
      return NextResponse.json({ error: 'Incorrect Security PIN.' }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true, hasPin: check.hasPin, locked: false });
    res.cookies.set(
      PIN_UNLOCK_COOKIE_NAME,
      signPinUnlockToken(session.id),
      buildCookieOptions(60 * 15, request)
    );
    return res;
  }

  if (action === 'remove' && pin) {
    const check = await verifyWorkspaceSecurityPin(session.mode, session.id, pin);
    if (!check.valid) {
      return NextResponse.json({ error: 'Current Security PIN does not match.' }, { status: 401 });
    }
    await updateWorkspaceSecurityPin(session.mode, session.id, null);
    const res = NextResponse.json({ ok: true, hasPin: false, locked: false });
    res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
    return res;
  }

  return NextResponse.json({ error: 'Unsupported PIN action.' }, { status: 400 });
}
