import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieJar = new Map<string, string>();
let mockGeminiBehavior: 'valid-triage' | 'valid-scan' | 'bad-json' | 'throw' = 'valid-triage';

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

vi.mock('@google/genai', () => ({
  Type: { OBJECT: 'OBJECT', STRING: 'STRING', ARRAY: 'ARRAY', NUMBER: 'NUMBER' },
  GoogleGenAI: class {
    models = {
      generateContent: async () => {
        if (mockGeminiBehavior === 'throw') {
          throw new Error('Simulated Gemini timeout or outage');
        }
        if (mockGeminiBehavior === 'bad-json') {
          return { text: '{"notValid": true}' };
        }
        if (mockGeminiBehavior === 'valid-scan') {
          return {
            text: JSON.stringify([
              {
                name: '=Amul Ghee',
                quantity: 6,
                unitPrice: 540,
                category: 'Dairy',
                expiryDate: '2026-12-20',
              },
            ]),
          };
        }
        return {
          text: JSON.stringify({
            aiSummary: 'Prioritize dairy clearance and create tea-biscuit combos.',
            insights: ['Run counter flash sale on near-expiry dairy today.'],
            clearanceActions: [],
            bundleSuggestions: [
              {
                title: 'AI Tea & Snack Pair',
                itemIds: ['demo-item-1', 'demo-item-2'],
                reason: 'Pairs near-expiry dairy with daily breakfast bread.',
                discountPercent: 20,
                potentialBenefit: 'Accelerates counter turnover immediately.',
              },
            ],
          }),
        };
      },
    };
  },
}));

import { POST as demoPost } from '@/app/api/auth/demo/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as pinGet, POST as pinPost } from '@/app/api/auth/pin/route';
import { DELETE as sessionDelete } from '@/app/api/auth/session/route';
import { POST as signupPost } from '@/app/api/auth/signup/route';
import { DELETE as bundlesDelete, GET as bundlesGet, POST as bundlesPost } from '@/app/api/bundles/route';
import { POST as intelligencePost } from '@/app/api/intelligence/route';
import { GET as exportGet } from '@/app/api/inventory/export/route';
import { GET as inventoryGet, POST as inventoryPost } from '@/app/api/inventory/route';
import { POST as samplePost } from '@/app/api/inventory/sample/route';
import { POST as scanPost } from '@/app/api/inventory/scan/route';
import { PATCH as merchantPatch } from '@/app/api/merchant/route';
import { POST as promosPost } from '@/app/api/promos/route';
import { clearAiCacheForTests } from '@/lib/ai/client';
import { PIN_UNLOCK_COOKIE_NAME, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { resetRateLimiterForTests } from '@/lib/security/rateLimit';

describe('Mocked Gemini AI Integration, Fallbacks & Additional Route Coverage', () => {
  const prevKey = process.env.GEMINI_API_KEY;

  beforeEach(async () => {
    cookieJar.clear();
    clearAiCacheForTests();
    resetRateLimiterForTests();
    process.env.GEMINI_API_KEY = 'test-mocked-gemini-key-value';

    const demoRes = await demoPost(
      new Request('http://localhost/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
        body: JSON.stringify({ reset: true }),
      })
    );
    const cookieVal = demoRes.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieVal) cookieJar.set(SESSION_COOKIE_NAME, cookieVal);
  });

  it('enhances triage via mocked Gemini and resolves ai-bundle IDs cleanly in /api/promos', async () => {
    mockGeminiBehavior = 'valid-triage';
    const aiTriageRes = await intelligencePost(
      new Request('http://localhost/api/intelligence', { method: 'POST' })
    );
    expect(aiTriageRes.status).toBe(200);
    const triageBody = await aiTriageRes.json();
    expect(triageBody.report.aiPowered).toBe(true);
    const aiBundle = triageBody.report.smartBundling[0];
    expect(aiBundle.id).toContain('ai-bundle-');

    const promoRes = await promosPost(
      new Request('http://localhost/api/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bundleId: aiBundle.id,
          bundleTitle: aiBundle.title,
          promotionType: 'bundle',
          discountPercent: 20,
          language: 'mr',
          tone: 'formal',
        }),
      })
    );
    expect(promoRes.status).toBe(200);
    const promoBody = await promoRes.json();
    expect(promoBody.productName).toBe('AI Tea & Snack Pair');
    expect(promoBody.originalPrice).toBeGreaterThan(0);
  });

  it('falls back safely when mocked Gemini returns malformed JSON or throws in scan/triage', async () => {
    mockGeminiBehavior = 'bad-json';
    const triageFallback = await intelligencePost(
      new Request('http://localhost/api/intelligence', { method: 'POST' })
    );
    expect(triageFallback.status).toBe(200);
    expect((await triageFallback.json()).report.aiPowered).toBe(false);

    mockGeminiBehavior = 'throw';
    const scanFallback = await scanPost(
      new Request('http://localhost/api/inventory/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: 'data:image/jpeg;base64,' + 'A'.repeat(64),
          mimeType: 'image/jpeg',
        }),
      })
    );
    expect(scanFallback.status).toBe(200);
    const scanFallbackBody = await scanFallback.json();
    expect(scanFallbackBody.fallback).toBe(true);
    expect(scanFallbackBody.extractedText).toContain('Amul Butter');

    mockGeminiBehavior = 'valid-scan';
    clearAiCacheForTests();
    const scanOk = await scanPost(
      new Request('http://localhost/api/inventory/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: 'data:image/jpeg;base64,' + 'B'.repeat(64),
          mimeType: 'image/jpeg',
        }),
      })
    );
    expect(scanOk.status).toBe(200);
    const scanOkBody = await scanOk.json();
    expect(scanOkBody.aiPowered).toBe(true);
    // Formula prefix "=" must be stripped from scanned names
    expect(scanOkBody.extractedText).not.toContain('=Amul Ghee');
    expect(scanOkBody.extractedText).toContain('Amul Ghee');

    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  });

  it('covers bundles GET/DELETE, merchant PATCH, CSV export, sample seeding, 413 cap & demo 429', async () => {
    const bundleCreate = await bundlesPost(
      new Request('http://localhost/api/bundles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Tea Time Saver',
          itemIds: ['demo-item-1', 'demo-item-2'],
          discountPercent: 10,
        }),
      })
    );
    expect(bundleCreate.status).toBe(201);
    const createdBundle = (await bundleCreate.json()).bundle;

    const listRes = await bundlesGet(new Request('http://localhost/api/bundles'));
    expect(listRes.status).toBe(200);

    const delRes = await bundlesDelete(
      new Request(`http://localhost/api/bundles?id=${encodeURIComponent(createdBundle.id)}`, {
        method: 'DELETE',
      })
    );
    expect(delRes.status).toBe(200);

    const patchLang = await merchantPatch(
      new Request('http://localhost/api/merchant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: 'hi' }),
      })
    );
    expect(patchLang.status).toBe(200);

    const csvRes = await exportGet(new Request('http://localhost/api/inventory/export'));
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get('content-type')).toContain('text/csv');

    const sampleRes = await samplePost(
      new Request('http://localhost/api/inventory/sample', { method: 'POST' })
    );
    expect(sampleRes.status).toBe(200);

    const oversized = await inventoryPost(
      new Request('http://localhost/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bulkText: 'x'.repeat(60_000) }),
      })
    );
    expect(oversized.status).toBe(413);

    // Trigger demo rate limit after burst from single IP
    resetRateLimiterForTests();
    let hit429 = false;
    for (let i = 0; i < 20; i += 1) {
      const r = await demoPost(
        new Request('http://localhost/api/auth/demo', {
          method: 'POST',
          headers: { 'x-forwarded-for': '203.0.113.88' },
        })
      );
      if (r.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });

  it('serves unified /api/inventory triage and enforces Counter Security PIN lock & brute-force cap', async () => {
    const unifiedRes = await inventoryGet(new Request('http://localhost/api/inventory'));
    expect(unifiedRes.status).toBe(200);
    const unified = await unifiedRes.json();
    expect(unified.triage).toBeDefined();
    expect(Array.isArray(unified.triage.urgentClearance)).toBe(true);
    expect(unified.hasSecurityPin).toBe(false);
    expect(unified.pinLocked).toBe(false);

    // Enable 4-digit Counter PIN
    const setRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.91' },
        body: JSON.stringify({ action: 'set', pin: '4829' }),
      })
    );
    expect(setRes.status).toBe(200);
    const unlockCookie = setRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value;
    expect(unlockCookie).toBeTruthy();
    if (unlockCookie) cookieJar.set(PIN_UNLOCK_COOKIE_NAME, unlockCookie);

    // Explicitly lock counter and confirm GET reflects locked=true
    const lockRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'lock' }),
      })
    );
    expect(lockRes.status).toBe(200);
    cookieJar.delete(PIN_UNLOCK_COOKIE_NAME);

    const lockedState = await (await pinGet(new Request('http://localhost/api/auth/pin'))).json();
    expect(lockedState).toEqual({ hasPin: true, locked: true });

    // Wrong PIN returns 401
    const wrongRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.91' },
        body: JSON.stringify({ action: 'verify', pin: '0000' }),
      })
    );
    expect(wrongRes.status).toBe(401);

    // Correct PIN unlocks counter cleanly
    const verifyRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.91' },
        body: JSON.stringify({ action: 'verify', pin: '4829' }),
      })
    );
    expect(verifyRes.status).toBe(200);
    const refreshedUnlock = verifyRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value;
    if (refreshedUnlock) cookieJar.set(PIN_UNLOCK_COOKIE_NAME, refreshedUnlock);

    const unlockedState = await (await pinGet(new Request('http://localhost/api/auth/pin'))).json();
    expect(unlockedState).toEqual({ hasPin: true, locked: false });

    // Remove PIN cleanly
    const removeRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.91' },
        body: JSON.stringify({ action: 'remove', pin: '4829' }),
      })
    );
    expect(removeRes.status).toBe(200);

    // Brute-force lockout (>6 PIN calls/min -> 429)
    let hitPin429 = false;
    for (let i = 0; i < 6; i += 1) {
      const r = await pinPost(
        new Request('http://localhost/api/auth/pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.91' },
          body: JSON.stringify({ action: 'verify', pin: '1234' }),
        })
      );
      if (r.status === 429) {
        hitPin429 = true;
        break;
      }
    }
    expect(hitPin429).toBe(true);
  });

  it('requires PIN after sign out and fresh sign in, redacts locked inventory, and returns 423 on locked API writes', async () => {
    resetRateLimiterForTests();
    cookieJar.clear();

    const signupRes = await signupPost(
      new Request('http://localhost/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.95' },
        body: JSON.stringify({
          ownerName: 'Ramesh',
          businessName: 'Patel Kirana',
          businessCategory: 'Grocery & Kirana',
          shopLocation: 'Pune',
          email: `pincheck-${Date.now()}@patelkirana.in`,
          password: 'Password@123',
          taxIdType: 'pan',
          taxIdValue: 'ABCPK1234D',
        }),
      })
    );
    expect(signupRes.status).toBe(201);
    const sessionVal = signupRes.cookies.get(SESSION_COOKIE_NAME)?.value;
    expect(sessionVal).toBeTruthy();
    if (sessionVal) cookieJar.set(SESSION_COOKIE_NAME, sessionVal);
    const createdEmail = (await signupRes.json()).user.email as string;

    // Enable 4-digit PIN
    const pinSetRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.95' },
        body: JSON.stringify({ action: 'set', pin: '6543' }),
      })
    );
    expect(pinSetRes.status).toBe(200);
    const initialUnlock = pinSetRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value;
    if (initialUnlock) cookieJar.set(PIN_UNLOCK_COOKIE_NAME, initialUnlock);

    // Sign Out must clear both session AND PIN unlock cookies
    const logoutRes = await sessionDelete(
      new Request('http://localhost/api/auth/session', { method: 'DELETE' })
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.cookies.get(SESSION_COOKIE_NAME)?.value).toBe('');
    expect(logoutRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value).toBe('');
    cookieJar.clear();

    // Fresh Sign In must clear PIN unlock cookie and flag requiresPin: true
    const loginRes = await loginPost(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.95' },
        body: JSON.stringify({ email: createdEmail, password: 'Password@123' }),
      })
    );
    expect(loginRes.status).toBe(200);
    expect(loginRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value).toBe('');
    const loginBody = await loginRes.json();
    expect(loginBody.requiresPin).toBe(true);
    const freshSession = loginRes.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (freshSession) cookieJar.set(SESSION_COOKIE_NAME, freshSession);

    // Locked session redacts GET /api/inventory and blocks API mutations with 423 Locked
    const lockedInv = await (await inventoryGet(new Request('http://localhost/api/inventory'))).json();
    expect(lockedInv.pinLocked).toBe(true);
    expect(lockedInv.items).toEqual([]);
    expect(lockedInv.triage).toBeNull();

    const blockedSample = await samplePost(
      new Request('http://localhost/api/inventory/sample', { method: 'POST' })
    );
    expect(blockedSample.status).toBe(423);

    // Verify PIN unlocks full access
    const unlockRes = await pinPost(
      new Request('http://localhost/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.95' },
        body: JSON.stringify({ action: 'verify', pin: '6543' }),
      })
    );
    expect(unlockRes.status).toBe(200);
    const unlockedCookie = unlockRes.cookies.get(PIN_UNLOCK_COOKIE_NAME)?.value;
    if (unlockedCookie) cookieJar.set(PIN_UNLOCK_COOKIE_NAME, unlockedCookie);

    const unlockedSample = await samplePost(
      new Request('http://localhost/api/inventory/sample', { method: 'POST' })
    );
    expect(unlockedSample.status).toBe(200);
  });
});
