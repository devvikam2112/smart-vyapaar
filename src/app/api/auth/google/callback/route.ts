import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  buildCookieOptions,
  encryptSecret,
  exchangeGoogleAuthCode,
  getSafeAppOrigin,
  OAUTH_STATE_COOKIE_NAME,
  PIN_UNLOCK_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionPayload,
  type InternalSessionData,
} from '@/lib/auth/session';
import { getMerchantWorkspace } from '@/lib/db/repository';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getSafeAppOrigin(request);
  const code = url.searchParams.get('code');
  const stateRaw = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  if (oauthError) {
    return NextResponse.redirect(`${origin}/?authError=${encodeURIComponent(oauthError)}`);
  }

  if (!code || !stateRaw) {
    return NextResponse.redirect(`${origin}/?authError=missing_oauth_params`);
  }

  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;

  let parsedState: { nonce?: string; next?: string } = {};
  try {
    parsedState = JSON.parse(Buffer.from(stateRaw, 'base64url').toString('utf8'));
  } catch {
    return NextResponse.redirect(`${origin}/?authError=invalid_oauth_state`);
  }

  if (!expectedNonce || parsedState.nonce !== expectedNonce) {
    return NextResponse.redirect(`${origin}/?authError=oauth_state_mismatch`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const identity = await exchangeGoogleAuthCode(code, redirectUri);

    await getMerchantWorkspace('google', identity.googleSub, {
      name: identity.name,
      email: identity.email,
    });

    const sessionData: InternalSessionData = {
      id: identity.googleSub,
      mode: 'google',
      name: identity.name,
      email: identity.email,
      picture: identity.picture,
      exp: Date.now() + 12 * 60 * 60 * 1000,
      encryptedGoogleTokens: identity.tokenBundle
        ? encryptSecret(JSON.stringify(identity.tokenBundle))
        : undefined,
    };

    const nextPath =
      parsedState.next && parsedState.next.startsWith('/') && !parsedState.next.startsWith('//')
        ? parsedState.next
        : '/dashboard';

    const res = NextResponse.redirect(`${origin}${nextPath}`);
    res.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionPayload(sessionData),
      buildCookieOptions(undefined, request)
    );
    res.cookies.set(OAUTH_STATE_COOKIE_NAME, '', buildCookieOptions(0, request));
    res.cookies.set(PIN_UNLOCK_COOKIE_NAME, '', buildCookieOptions(0, request));
    return res;
  } catch (err) {
    console.error('[Google OAuth callback error]', (err as Error).message);
    return NextResponse.redirect(`${origin}/?authError=google_verification_failed`);
  }
}
