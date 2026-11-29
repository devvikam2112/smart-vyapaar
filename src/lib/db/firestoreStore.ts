import { JWT } from 'google-auth-library';
import { envConfig } from '@/lib/config/env';
import type { TenantWorkspace } from '@/lib/db/localStore';

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getFirestoreToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }
  const client = new JWT({
    email: envConfig.firebaseClientEmail,
    key: envConfig.firebasePrivateKey,
    scopes: ['https://www.googleapis.com/auth/datastore'],
  });
  const tokenRes = await client.authorize();
  if (!tokenRes.access_token) {
    throw new Error('Failed to obtain Firestore access token.');
  }
  cachedToken = {
    token: tokenRes.access_token,
    expiresAt: tokenRes.expiry_date ?? Date.now() + 50 * 60_000,
  };
  return tokenRes.access_token;
}

export async function loadFromFirestore(tenantKey: string): Promise<TenantWorkspace | null> {
  try {
    const token = await getFirestoreToken();
    const url = `https://firestore.googleapis.com/v1/projects/${envConfig.firebaseProjectId}/databases/(default)/documents/merchants/${encodeURIComponent(
      tenantKey
    )}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Firestore read failed: ${res.status}`);
    const doc = (await res.json()) as {
      fields?: { payloadJson?: { stringValue?: string } };
    };
    const rawJson = doc.fields?.payloadJson?.stringValue;
    if (!rawJson) return null;
    const parsed = JSON.parse(rawJson) as TenantWorkspace;
    return { ...parsed, customBundles: parsed.customBundles ?? [] };
  } catch (err) {
    console.warn('[Firestore fallback to local store]', (err as Error).message);
    return null;
  }
}

export async function saveToFirestore(
  tenantKey: string,
  workspace: TenantWorkspace
): Promise<boolean> {
  try {
    const token = await getFirestoreToken();
    const url = `https://firestore.googleapis.com/v1/projects/${envConfig.firebaseProjectId}/databases/(default)/documents/merchants/${encodeURIComponent(
      tenantKey
    )}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          payloadJson: { stringValue: JSON.stringify(workspace) },
          updatedAt: { stringValue: new Date().toISOString() },
        },
      }),
    });
    return res.ok;
  } catch (err) {
    console.warn('[Firestore write fallback]', (err as Error).message);
    return false;
  }
}
