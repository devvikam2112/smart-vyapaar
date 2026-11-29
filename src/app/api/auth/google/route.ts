import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  getGoogleConsentUrl,
  OAUTH_STATE_COOKIE_NAME,
} from '@/lib/auth/session';
import { envConfig, isGoogleOAuthConfigured } from '@/lib/config/env';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeSheetsScope = url.searchParams.get('scope') === 'sheets';
  const returnTo = url.searchParams.get('next') || (includeSheetsScope ? '/settings' : '/dashboard');
  const origin = `${url.protocol}//${url.host}` || envConfig.appUrl;

  if (!isGoogleOAuthConfigured()) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('googlePending', '1');
    return NextResponse.redirect(loginUrl);
  }

  const nonce = crypto.randomBytes(16).toString('hex');
  const safeNext = returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/dashboard';
  const statePayload = Buffer.from(JSON.stringify({ nonce, next: safeNext }), 'utf8').toString(
    'base64url'
  );

  const redirectUri = `${origin}/api/auth/google/callback`;
  const consentUrl = getGoogleConsentUrl({
    includeSheetsScope,
    state: statePayload,
    redirectUri,
  });

  const res = NextResponse.redirect(consentUrl);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, nonce, buildCookieOptions(600));
  return res;
}
