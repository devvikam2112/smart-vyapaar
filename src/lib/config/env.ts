import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

const globalForSecret = globalThis as unknown as { __svRuntimeSecret?: string };

export const envConfig = {
  get appUrl(): string {
    return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  },
  get dataDir(): string {
    if (process.env.SMARTVYAPAAR_DATA_DIR) {
      return process.env.SMARTVYAPAAR_DATA_DIR;
    }
    if (process.env.DATA_DIR) {
      return process.env.DATA_DIR;
    }
    return process.env.VERCEL
      ? path.join(os.tmpdir(), 'smart-vyapaar-data')
      : path.join(process.cwd(), 'data');
  },
  get sessionSecret(): string {
    const secret = process.env.SESSION_SECRET;
    if (secret && secret.length >= 16) return secret;
    if (process.env.NODE_ENV !== 'production') {
      return 'smartvyapaar-local-dev-session-secret-key-2026';
    }
    if (!globalForSecret.__svRuntimeSecret) {
      console.warn(
        '[SmartVyapaar] SESSION_SECRET not set; using ephemeral CSPRNG secret. Configure SESSION_SECRET in production env vars.'
      );
      globalForSecret.__svRuntimeSecret = crypto.randomBytes(32).toString('hex');
    }
    return globalForSecret.__svRuntimeSecret;
  },
  get geminiApiKey(): string | undefined {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || undefined;
  },
  get geminiModel(): string {
    const raw = process.env.GEMINI_MODEL;
    if (!raw || raw === 'gemini-2.5-flash' || raw === 'gemini-3.7-flash') {
      return 'gemini-flash-lite-latest';
    }
    return raw;
  },
  get googleClientId(): string | undefined {
    return process.env.GOOGLE_CLIENT_ID || undefined;
  },
  get googleClientSecret(): string | undefined {
    return process.env.GOOGLE_CLIENT_SECRET || undefined;
  },
  get firebaseProjectId(): string | undefined {
    return process.env.FIREBASE_PROJECT_ID || undefined;
  },
  get firebaseClientEmail(): string | undefined {
    return process.env.FIREBASE_CLIENT_EMAIL || undefined;
  },
  get firebasePrivateKey(): string | undefined {
    return process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n') || undefined;
  },
  get googleMapsApiKey(): string | undefined {
    return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || undefined;
  },
};

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(envConfig.googleClientId && envConfig.googleClientSecret);
}

export function isGeminiConfigured(): boolean {
  return Boolean(envConfig.geminiApiKey && !envConfig.geminiApiKey.startsWith('your-'));
}

export function isFirestoreConfigured(): boolean {
  return Boolean(
    envConfig.firebaseProjectId &&
      envConfig.firebaseClientEmail &&
      envConfig.firebasePrivateKey &&
      !envConfig.firebaseProjectId.startsWith('your-')
  );
}
