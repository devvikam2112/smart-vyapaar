import { describe, expect, it, vi } from 'vitest';

const cookieJar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

import { GET as healthGet } from '@/app/api/health/route';
import { POST as demoPost } from '@/app/api/auth/demo/route';
import { POST as signupPost } from '@/app/api/auth/signup/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as inventoryGet, POST as inventoryPost } from '@/app/api/inventory/route';
import {
  PUT as inventoryPut,
  PATCH as inventoryPatch,
  DELETE as inventoryDelete,
} from '@/app/api/inventory/[id]/route';
import { POST as intelligencePost } from '@/app/api/intelligence/route';
import { POST as promosPost } from '@/app/api/promos/route';
import { POST as bundlesPost } from '@/app/api/bundles/route';
import { POST as chatPost } from '@/app/api/chat/route';
import { POST as verifyTaxPost } from '@/app/api/verify/tax-id/route';
import { POST as sheetsExportPost } from '@/app/api/sheets/export/route';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';

describe('API Route Handlers End-to-End Integration', () => {
  it('returns health status and rejects unauthenticated requests', async () => {
    cookieJar.clear();
    const healthRes = await healthGet();
    expect(healthRes.status).toBe(200);
    const healthBody = await healthRes.json();
    expect(healthBody.service).toBe('SmartVyapaar');

    const unauthRes = await inventoryGet(new Request('http://localhost/api/inventory'));
    expect(unauthRes.status).toBe(401);
  });

  it('launches Demo, performs full CRUD, triage, bundles, Maps promos, chat, and blocks Sheets', async () => {
    cookieJar.clear();

    const demoRes = await demoPost(
      new Request('http://localhost/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      })
    );
    expect(demoRes.status).toBe(200);
    const sessionCookie = demoRes.cookies.get(SESSION_COOKIE_NAME);
    expect(sessionCookie?.value).toBeTruthy();
    cookieJar.set(SESSION_COOKIE_NAME, sessionCookie!.value);

    // Fetch seeded demo inventory
    const listRes = await inventoryGet(new Request('http://localhost/api/inventory'));
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.items.length).toBeGreaterThanOrEqual(10);

    // Reject negative unit price server-side
    const badCreateRes = await inventoryPost(
      new Request('http://localhost/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Invalid Product',
          category: 'Snacks',
          quantity: 5,
          unitPrice: -50,
          expiryOrRestockDate: '2026-12-20',
        }),
      })
    );
    expect(badCreateRes.status).toBe(400);

    // Create, update, and delete valid item
    const goodCreateRes = await inventoryPost(
      new Request('http://localhost/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Kissan Jam 500g',
          category: 'Grocery',
          quantity: 12,
          unitPrice: 185,
          expiryOrRestockDate: '2026-12-25',
          minThreshold: 4,
        }),
      })
    );
    expect(goodCreateRes.status).toBe(201);
    const createdBody = await goodCreateRes.json();
    const createdId = createdBody.item.id as string;

    const putRes = await inventoryPut(
      new Request(`http://localhost/api/inventory/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Kissan Jam 500g',
          category: 'Grocery',
          quantity: 18,
          unitPrice: 180,
          expiryOrRestockDate: '2026-12-25',
          minThreshold: 4,
        }),
      }),
      { params: Promise.resolve({ id: createdId }) }
    );
    expect(putRes.status).toBe(200);
    expect((await putRes.json()).item.quantity).toBe(18);

    // Quick Counter Sale -> drops below minThreshold (4) and triggers lowStockTriggered
    const sellPatchRes = await inventoryPatch(
      new Request(`http://localhost/api/inventory/${createdId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sell', amount: 15 }),
      }),
      { params: Promise.resolve({ id: createdId }) }
    );
    expect(sellPatchRes.status).toBe(200);
    const sellPatchBody = await sellPatchRes.json();
    expect(sellPatchBody.item.quantity).toBe(3);
    expect(sellPatchBody.lowStockTriggered).toBe(true);

    // Oversell beyond shelf quantity must reject cleanly
    const oversellRes = await inventoryPatch(
      new Request(`http://localhost/api/inventory/${createdId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sell', amount: 20 }),
      }),
      { params: Promise.resolve({ id: createdId }) }
    );
    expect(oversellRes.status).toBe(400);

    // Quick Restock -> clears Low Stock
    const restockPatchRes = await inventoryPatch(
      new Request(`http://localhost/api/inventory/${createdId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restock', amount: 5 }),
      }),
      { params: Promise.resolve({ id: createdId }) }
    );
    expect(restockPatchRes.status).toBe(200);
    expect((await restockPatchRes.json()).item.quantity).toBe(8);

    const delRes = await inventoryDelete(
      new Request(`http://localhost/api/inventory/${createdId}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: createdId }) }
    );
    expect(delRes.status).toBe(200);

    // Create custom bundle
    const bundleRes = await bundlesPost(
      new Request('http://localhost/api/bundles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Breakfast Saver',
          itemIds: [listData.items[0].id, listData.items[1].id],
          discountPercent: 15,
        }),
      })
    );
    expect(bundleRes.status).toBe(201);

    // Run stock triage
    const triageRes = await intelligencePost(
      new Request('http://localhost/api/intelligence', { method: 'POST' })
    );
    expect(triageRes.status).toBe(200);
    const triageBody = await triageRes.json();
    expect(triageBody.report.urgentClearance.length).toBeGreaterThan(0);

    // Generate Marathi promotion WITH Google Maps shop link
    const promoRes = await promosPost(
      new Request('http://localhost/api/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: listData.items[0].id,
          promotionType: 'clearance',
          discountPercent: 25,
          language: 'mr',
          tone: 'urgent',
          includeMapsLink: true,
        }),
      })
    );
    expect(promoRes.status).toBe(200);
    const promoBody = await promoRes.json();
    expect(promoBody.promo.language).toBe('mr');
    expect(promoBody.promo.whatsappMessage).toContain('https://www.google.com/maps/search/');

    // Ask live AI Vyapaar chat two different questions
    const chat1 = await chatPost(
      new Request('http://localhost/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'What is running low?', language: 'en', history: [] }),
      })
    );
    expect(chat1.status).toBe(200);
    const chat1Body = await chat1.json();
    expect(chat1Body.reply).toContain('Tata Salt');

    const chat2 = await chatPost(
      new Request('http://localhost/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'What is my total stock value?', language: 'en', history: [] }),
      })
    );
    expect(chat2.status).toBe(200);
    const chat2Body = await chat2.json();
    expect(chat2Body.reply).not.toBe(chat1Body.reply);

    // Sheets export blocked safely in Demo Mode
    const sheetsRes = await sheetsExportPost(
      new Request('http://localhost/api/sheets/export', { method: 'POST' })
    );
    expect(sheetsRes.status).toBe(403);
  });

  it('verifies GSTIN/PAN and isolates local signup & login accounts', async () => {
    cookieJar.clear();

    const taxBad = await verifyTaxPost(
      new Request('http://localhost/api/verify/tax-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'gstin', value: '27AABCU9603R1ZM' }),
      })
    );
    expect(taxBad.status).toBe(200);
    const taxBadBody = await taxBad.json();
    expect(taxBadBody.verification.valid).toBe(false);
    expect(taxBadBody.verification.message).not.toContain('expected');

    const email = `route.signup.${Date.now()}@smartvyapaar.in`;
    const suRes = await signupPost(
      new Request('http://localhost/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName: 'Ramesh Verma',
          businessName: 'Verma Medicals',
          businessCategory: 'Medical & Pharmacy',
          shopLocation: 'Andheri East, Mumbai',
          email,
          password: 'SecurePassword123',
          taxIdType: 'gstin',
          taxIdValue: '27AABCU9603R1ZN',
        }),
      })
    );
    expect(suRes.status).toBe(201);

    const loginRes = await loginPost(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'SecurePassword123' }),
      })
    );
    expect(loginRes.status).toBe(200);
    const loginCookie = loginRes.cookies.get(SESSION_COOKIE_NAME);
    cookieJar.set(SESSION_COOKIE_NAME, loginCookie!.value);

    // Newly registered merchant starts with 0 items (strictly isolated from Demo)
    const invRes = await inventoryGet(new Request('http://localhost/api/inventory'));
    expect(invRes.status).toBe(200);
    const invBody = await invRes.json();
    expect(invBody.items).toHaveLength(0);
    expect(invBody.profile.taxIdVerified).toBe(true);
  });
});
