import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  PIN_UNLOCK_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionPayload,
  toPublicSessionUser,
  type InternalSessionData,
} from '@/lib/auth/session';
import { registerLocalMerchant } from '@/lib/db/repository';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { signupSchema } from '@/lib/validation/inventory';

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientIdentifier(request), 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many signup attempts. Please wait a minute.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || 'Please check your registration details.';
    return NextResponse.json(
      { error: firstError, details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const { user } = await registerLocalMerchant(parsed.data);
    const sessionData: InternalSessionData = {
      id: user.id,
      mode: 'local',
      name: user.ownerName,
      email: user.email,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    };

    const res = NextResponse.json(
      { ok: true, user: toPublicSessionUser(sessionData) },
      { status: 201 }
    );
    res.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionPayload(sessionData),
      buildCookieOptions(undefined, request)
    );
    res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
    return res;
  } catch (err) {
    if ((err as Error).message === 'EMAIL_ALREADY_REGISTERED') {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in instead.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Unable to create account right now.' },
      { status: 500 }
    );
  }
}
