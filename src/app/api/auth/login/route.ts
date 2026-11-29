import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  PIN_UNLOCK_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionPayload,
  toPublicSessionUser,
  type InternalSessionData,
} from '@/lib/auth/session';
import { authenticateLocalMerchant, getMerchantWorkspace } from '@/lib/db/repository';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { loginSchema } from '@/lib/validation/inventory';

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientIdentifier(request), 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait a minute.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Enter valid email and password.' },
      { status: 400 }
    );
  }

  const user = await authenticateLocalMerchant(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { error: 'Invalid email or password.' },
      { status: 401 }
    );
  }

  const workspace = await getMerchantWorkspace('local', user.id, {
    name: user.ownerName,
    email: user.email,
  });

  const sessionData: InternalSessionData = {
    id: user.id,
    mode: 'local',
    name: user.ownerName,
    email: user.email,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };

  const res = NextResponse.json({
    ok: true,
    user: toPublicSessionUser(sessionData),
    requiresPin: Boolean(workspace.pinHash),
  });
  res.cookies.set(
    SESSION_COOKIE_NAME,
    signSessionPayload(sessionData),
    buildCookieOptions(undefined, request)
  );
  // Always require explicit Counter PIN entry upon a fresh Sign-In when enabled
  res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
  return res;
}
