import crypto from 'node:crypto';
import { get as blobGet, put as blobPut } from '@vercel/blob';

export function isVercelBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL && process.env.BLOB_STORE_ID)
  );
}

export function getUserBlobPath(emailKey: string): string {
  const hash = crypto.createHash('sha256').update(emailKey).digest('hex');
  return `smartvyapaar/users/${hash}.json`;
}

export function getTenantBlobPath(tenantKey: string): string {
  return `smartvyapaar/tenants/${tenantKey}.json`;
}

export async function blobReadJson<T>(pathname: string): Promise<T | null> {
  try {
    const res = await blobGet(pathname, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const raw = await new Response(res.stream).text();
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function blobWriteJson(pathname: string, value: unknown): Promise<void> {
  await blobPut(pathname, JSON.stringify(value), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}
