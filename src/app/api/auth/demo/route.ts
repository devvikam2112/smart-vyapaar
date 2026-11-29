import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  createDemoSession,
  getServerSession,
  PIN_UNLOCK_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionPayload,
  toPublicSessionUser,
} from '@/lib/auth/session';
import { getMerchantWorkspace, resetDemoWorkspace } from '@/lib/db/repository';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';

export async function POST(request: Request) {
  const clientKey = `demo:${getClientIdentifier(request)}`;
  const rate = checkRateLimit(clientKey, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many demo session requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let reset = false;
  try {
    const body = (await request.json().catch(() => ({}))) as { reset?: boolean };
    reset = Boolean(body?.reset);
  } catch {
    reset = false;
  }

  const existing = await getServerSession();
  const demoSession = existing?.mode === 'demo' ? existing : createDemoSession();

  if (reset) {
    await resetDemoWorkspace(demoSession.id);
  } else {
    await getMerchantWorkspace('demo', demoSession.id);
  }

  const signed = signSessionPayload(demoSession);
  const res = NextResponse.json({
    ok: true,
    user: toPublicSessionUser(demoSession),
  });
  res.cookies.set(SESSION_COOKIE_NAME, signed, buildCookieOptions(undefined, request));
  if (reset || existing?.mode !== 'demo') {
    res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
  }
  return res;
}
