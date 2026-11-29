import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { OAuth2Client } from 'google-auth-library';
import { envConfig, isGoogleOAuthConfigured } from '@/lib/config/env';
import type { SessionUser } from '@/lib/types/domain';

export const SESSION_COOKIE_NAME = 'sv_session';
export const PIN_UNLOCK_COOKIE_NAME = 'sv_pin_unlock';
export const OAUTH_STATE_COOKIE_NAME = 'sv_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const PIN_UNLOCK_TTL_SECONDS = 60 * 15;

export function signPinUnlockToken(sessionId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ id: sessionId, exp: Date.now() + PIN_UNLOCK_TTL_SECONDS * 1000 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', deriveKey('pin-unlock'))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyPinUnlockToken(
  rawToken: string | undefined | null,
  expectedSessionId: string
): boolean {
  if (!rawToken || typeof rawToken !== 'string') return false;
  const parts = rawToken.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', deriveKey('pin-unlock'))
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(new Uint8Array(sigBuf), new Uint8Array(expBuf))
  ) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      id?: string;
      exp?: number;
    };
    return Boolean(
      parsed.id === expectedSessionId && typeof parsed.exp === 'number' && Date.now() <= parsed.exp
    );
  } catch {
    return false;
  }
}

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

function deriveKey(purpose: string): Uint8Array {
  return new Uint8Array(
    crypto.createHash('sha256').update(`${envConfig.sessionSecret}:${purpose}`).digest()
  );
}

/**
 * Encrypts sensitive OAuth tokens at rest using AES-256-GCM before cookie signing.
 */
export function encryptSecret(plaintext: string): string {
  const key = deriveKey('token-encryption');
  const iv = new Uint8Array(crypto.randomBytes(12));
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    new Uint8Array(cipher.update(plaintext, 'utf8')),
    new Uint8Array(cipher.final()),
  ]);
  const tag = cipher.getAuthTag();
  return `${Buffer.from(iv).toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

/**
 * Decrypts AES-256-GCM encrypted token payloads; returns null on tampering.
 */
export function decryptSecret(token: string): string | null {
  try {
    const [ivB64, tagB64, dataB64] = token.split('.');
    if (!ivB64 || !tagB64 || !dataB64) return null;
    const key = deriveKey('token-encryption');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      new Uint8Array(Buffer.from(ivB64, 'base64url'))
    );
    decipher.setAuthTag(new Uint8Array(Buffer.from(tagB64, 'base64url')));
    const decrypted = Buffer.concat([
      new Uint8Array(decipher.update(new Uint8Array(Buffer.from(dataB64, 'base64url')))),
      new Uint8Array(decipher.final()),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Signs session metadata with HMAC-SHA256.
 */
export function signSessionPayload(payload: InternalSessionData): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', deriveKey('session-hmac'))
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

/**
 * Verifies HMAC-SHA256 session cookie using timing-safe comparison and checks expiry.
 */
export function verifySessionToken(
  rawToken: string | undefined | null
): InternalSessionData | null {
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
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(new Uint8Array(sigBuf), new Uint8Array(expectedBuf))
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as InternalSessionData;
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
        sheetsConnected = Boolean(parsed.accessToken && parsed.scope?.includes('spreadsheets'));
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

/**
 * Resolves a validated canonical origin to prevent Host-header open redirect attacks.
 */
export function getSafeAppOrigin(request: Request): string {
  const configuredOrigin = new URL(envConfig.appUrl).origin;
  try {
    const reqUrl = new URL(request.url);
    const reqHost = reqUrl.hostname.toLowerCase();
    const configuredHost = new URL(configuredOrigin).hostname.toLowerCase();
    const isSameOrLocal =
      reqHost === configuredHost ||
      reqHost === 'localhost' ||
      reqHost === '127.0.0.1' ||
      reqHost.endsWith('.vercel.app');
    if (isSameOrLocal && (reqUrl.protocol === 'https:' || reqUrl.protocol === 'http:')) {
      return reqUrl.origin;
    }
  } catch {
    // Fall through to configured origin
  }
  return configuredOrigin;
}

/**
 * Builds hardened HttpOnly session cookie options, automatically enabling `Secure` over HTTPS.
 */
export function buildCookieOptions(maxAge = SESSION_TTL_SECONDS, request?: Request) {
  const forwardedProto = request?.headers.get('x-forwarded-proto')?.toLowerCase();
  const reqHttps = request ? request.url.startsWith('https://') || forwardedProto === 'https' : false;
  const isHttps = envConfig.appUrl.startsWith('https://') || reqHttps || process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps && !envConfig.appUrl.startsWith('http://localhost'),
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
