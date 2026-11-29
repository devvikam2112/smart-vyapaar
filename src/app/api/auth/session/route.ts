import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  getServerSession,
  PIN_UNLOCK_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  toPublicSessionUser,
} from '@/lib/auth/session';
import {
  isFirestoreConfigured,
  isGeminiConfigured,
  isGoogleOAuthConfigured,
} from '@/lib/config/env';

export async function GET() {
  const session = await getServerSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    user: session ? toPublicSessionUser(session) : null,
    capabilities: {
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      geminiConfigured: isGeminiConfigured(),
      firestoreConfigured: isFirestoreConfigured(),
    },
  });
}

export async function DELETE(request: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', buildCookieOptions(0, request));
  res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
  return res;
}
