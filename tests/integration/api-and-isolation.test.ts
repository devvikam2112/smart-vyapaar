import { describe, expect, it } from 'vitest';
import {
  createDemoSession,
  decryptSecret,
  encryptSecret,
  signSessionPayload,
  verifySessionToken,
} from '@/lib/auth/session';
import {
  addInventoryItem,
  deleteInventoryItem,
  getMerchantWorkspace,
  getTenantStorageKey,
  updateInventoryItem,
} from '@/lib/db/repository';
import { checkRateLimit } from '@/lib/security/rateLimit';

describe('Security, Session Integrity & Demo Isolation Integration', () => {
  it('signs and verifies session tokens and rejects tampered or expired tokens', () => {
    const session = createDemoSession('demo-qa-1');
    const token = signSessionPayload(session);

    const verified = verifySessionToken(token);
    expect(verified?.id).toBe('demo-qa-1');
    expect(verified?.mode).toBe('demo');

    // Tamper signature
    const tampered = `${token.slice(0, -3)}xyz`;
    expect(verifySessionToken(tampered)).toBeNull();

    // Expired token
    const expiredToken = signSessionPayload({ ...session, exp: Date.now() - 10_000 });
    expect(verifySessionToken(expiredToken)).toBeNull();
  });

  it('encrypts and decrypts OAuth token bundles with AES-256-GCM', () => {
    const secret = JSON.stringify({ accessToken: 'ya29.test-token', scope: 'spreadsheets' });
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain('ya29.test-token');
    expect(decryptSecret(encrypted)).toBe(secret);
    expect(decryptSecret('corrupt.payload.here')).toBeNull();
  });

  it('strictly isolates Demo sandbox data from Google authenticated merchant records', async () => {
    const sharedSub = `isolation-check-${Date.now()}`;
    expect(getTenantStorageKey('demo', sharedSub)).not.toBe(
      getTenantStorageKey('google', sharedSub)
    );

    const demoWs = await getMerchantWorkspace('demo', sharedSub);
    const googleWs = await getMerchantWorkspace('google', sharedSub, {
      name: 'Test Merchant',
      email: 'merchant@example.com',
    });

    // Demo starts with 10 realistic sample products; real merchant starts clean (0 products)
    expect(demoWs.items.length).toBeGreaterThanOrEqual(10);
    expect(googleWs.items.length).toBe(0);

    // Mutate Google workspace and verify Demo remains untouched
    const added = await addInventoryItem('google', sharedSub, {
      name: 'Private Merchant Rice 5kg',
      category: 'Staples',
      quantity: 12,
      unitPrice: 320,
      expiryOrRestockDate: '2027-01-15',
      dateType: 'expiry',
      minThreshold: 4,
    });

    const updated = await updateInventoryItem('google', sharedSub, added.id, {
      name: 'Private Merchant Rice 5kg',
      category: 'Staples',
      quantity: 18,
      unitPrice: 320,
      expiryOrRestockDate: '2027-01-15',
      dateType: 'expiry',
      minThreshold: 4,
    });
    expect(updated?.quantity).toBe(18);

    const demoAfter = await getMerchantWorkspace('demo', sharedSub);
    expect(demoAfter.items.some((i) => i.name.includes('Private Merchant Rice'))).toBe(false);

    const deleted = await deleteInventoryItem('google', sharedSub, added.id);
    expect(deleted).toBe(true);
  });

  it('enforces API rate limiting after threshold', () => {
    const key = `rate-test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
