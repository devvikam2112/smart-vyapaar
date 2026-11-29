import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { OAuth2Client } from 'google-auth-library';
import { envConfig, isGoogleOAuthConfigured } from '@/lib/config/env';
import type { SessionUser } from '@/lib/types/domain';

export const SESSION_COOKIE_NAME = 'sv_session';
export const OAUTH_STATE_COOKIE_NAME = 'sv_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface InternalSessionData {
  id: string;
  mode: 'google' | 'local' | 'demo';
  name: string;
  email: string;
  picture?: string;
  exp: number;
  encryptedGoogleTokens?: string;
  lastSheetUrl?: string;
  lastSheetSyncedAt?: string;
}

export interface GoogleTokenBundle {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  scope?: string;
}

function deriveKey(purpose: string): Buffer {
  return crypto.createHash('sha256').update(`${envConfig.sessionSecret}:${purpose}`).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = deriveKey('token-encryption');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(token: string): string | null {
  try {
    const [ivB64, tagB64, dataB64] = token.split('.');
    if (!ivB64 || !tagB64 || !dataB64) return null;
    const key = deriveKey('token-encryption');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivB64, 'base64url')
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function signSessionPayload(payload: InternalSessionData): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', deriveKey('session-hmac'))
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(rawToken: string | undefined | null): InternalSessionData | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;

  const expectedSig = crypto
    .createHmac('sha256', deriveKey('session-hmac'))
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as InternalSessionData;
    if (!parsed || !parsed.id || !parsed.mode || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function toPublicSessionUser(session: InternalSessionData): SessionUser {
  let sheetsConnected = false;
  if (session.encryptedGoogleTokens) {
    const raw = decryptSecret(session.encryptedGoogleTokens);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as GoogleTokenBundle;
        sheetsConnected = Boolean(
          parsed.accessToken && parsed.scope?.includes('spreadsheets')
        );
      } catch {
        sheetsConnected = false;
      }
    }
  }

  return {
    id: session.id,
    mode: session.mode,
    name: session.name,
    email: session.email,
    picture: session.picture,
    sheetsConnected,
    lastSheetUrl: session.lastSheetUrl,
    lastSheetSyncedAt: session.lastSheetSyncedAt,
  };
}

export async function getServerSession(): Promise<InternalSessionData | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

export function buildCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  const isHttps = envConfig.appUrl.startsWith('https://');
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge,
  };
}

export function createDemoSession(demoSandboxId?: string): InternalSessionData {
  const id = demoSandboxId || `demo-${crypto.randomUUID().slice(0, 8)}`;
  return {
    id,
    mode: 'demo',
    name: 'Rajesh Sharma (Demo)',
    email: 'demo@smartvyapaar.local',
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
}

export function createOAuthClient(redirectUri?: string): OAuth2Client {
  if (!isGoogleOAuthConfigured()) {
    throw new Error('Google OAuth is not configured on the server.');
  }
  return new OAuth2Client(
    envConfig.googleClientId,
    envConfig.googleClientSecret,
    redirectUri || `${envConfig.appUrl}/api/auth/google/callback`
  );
}

export function getGoogleConsentUrl(options: {
  includeSheetsScope: boolean;
  state: string;
  redirectUri: string;
}): string {
  const client = createOAuthClient(options.redirectUri);
  const scopes = ['openid', 'email', 'profile'];
  if (options.includeSheetsScope) {
    // Minimal scopes needed only to create & update the merchant's SmartVyapaar inventory sheet
    scopes.push('https://www.googleapis.com/auth/spreadsheets');
  }

  return client.generateAuthUrl({
    access_type: options.includeSheetsScope ? 'offline' : 'online',
    scope: scopes,
    include_granted_scopes: true,
    prompt: options.includeSheetsScope ? 'consent select_account' : 'select_account',
    state: options.state,
  });
}

export async function exchangeGoogleAuthCode(code: string, redirectUri: string) {
  const client = createOAuthClient(redirectUri);
  const { tokens } = await client.getToken(code);

  if (!tokens.id_token) {
    throw new Error('Google did not return a verifiable ID token.');
  }

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: envConfig.googleClientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error('Invalid Google user profile returned.');
  }

  const tokenBundle: GoogleTokenBundle | undefined = tokens.access_token
    ? {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? undefined,
        expiryDate: tokens.expiry_date ?? undefined,
        scope: tokens.scope ?? undefined,
      }
    : undefined;

  return {
    googleSub: payload.sub,
    email: payload.email,
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture,
    tokenBundle,
  };
}

export function extractGoogleTokens(session: InternalSessionData): GoogleTokenBundle | null {
  if (!session.encryptedGoogleTokens) return null;
  const decrypted = decryptSecret(session.encryptedGoogleTokens);
  if (!decrypted) return null;
  try {
    return JSON.parse(decrypted) as GoogleTokenBundle;
  } catch {
    return null;
  }
}
