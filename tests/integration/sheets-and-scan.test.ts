import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportInventoryToGoogleSheet } from '@/lib/sheets/exporter';
import { createDemoInventory } from '@/lib/db/demoSeed';

const cookieJar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

import { POST as demoPost } from '@/app/api/auth/demo/route';
import { POST as scanPost } from '@/app/api/inventory/scan/route';
import { PUT as merchantPut } from '@/app/api/merchant/route';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';

describe('Google Sheets Exporter, Vision Bill Scan & Merchant Profile API', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('creates, populates, and formats a Google Sheet via Sheets API v4', async () => {
    const fetchMock = vi
      .fn()
      // 1. Create spreadsheet
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            spreadsheetId: 'sheet-123',
            spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-123',
            sheets: [{ properties: { sheetId: 0 } }],
          }),
          { status: 200 }
        )
      )
      // 2. Write inventory rows
      .mockResolvedValueOnce(new Response(JSON.stringify({ updatedRows: 11 }), { status: 200 }))
      // 3. Format header row
      .mockResolvedValueOnce(new Response(JSON.stringify({ replies: [] }), { status: 200 }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const items = createDemoInventory();
    const res = await exportInventoryToGoogleSheet({
      accessToken: 'ya29.mock-token',
      businessName: 'Shree Ganesh Kirana',
      items,
    });

    expect(res.spreadsheetId).toBe('sheet-123');
    expect(res.exportedCount).toBe(items.length);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('throws SHEETS_REAUTH_REQUIRED on 401/403 from Google Sheets API', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 })) as unknown as typeof fetch;

    await expect(
      exportInventoryToGoogleSheet({
        accessToken: 'expired-token',
        businessName: 'Test Store',
        items: createDemoInventory(),
      })
    ).rejects.toThrow('SHEETS_REAUTH_REQUIRED');
  });

  it('validates bill scan payloads and merchant profile updates', async () => {
    cookieJar.clear();
    const demoRes = await demoPost(
      new Request('http://localhost/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      })
    );
    const cookie = demoRes.cookies.get(SESSION_COOKIE_NAME);
    cookieJar.set(SESSION_COOKIE_NAME, cookie!.value);

    // Invalid short base64 rejected
    const badScan = await scanPost(
      new Request('http://localhost/api/inventory/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: 'short', mimeType: 'image/png' }),
      })
    );
    expect(badScan.status).toBe(400);

    // Valid image payload falls back cleanly without GEMINI_API_KEY
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const goodScan = await scanPost(
        new Request('http://localhost/api/inventory/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk',
            mimeType: 'image/png',
          }),
        })
      );
      expect(goodScan.status).toBe(200);
      const scanBody = await goodScan.json();
      expect(scanBody.extractedText).toContain('Amul Butter');
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    }

    // Update merchant profile with valid GSTIN
    const putRes = await merchantPut(
      new Request('http://localhost/api/merchant', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: 'Shree Ganesh Kirana & Supermart',
          businessCategory: 'Grocery & Kirana',
          ownerName: 'Rajesh Sharma',
          shopLocation: 'Dadar West, Mumbai',
          preferredLanguage: 'hi',
          currency: 'INR',
          taxIdType: 'gstin',
          gstin: '27AABCU9603R1ZN',
        }),
      })
    );
    expect(putRes.status).toBe(200);
    const putBody = await putRes.json();
    expect(putBody.profile.taxIdVerified).toBe(true);
    expect(putBody.profile.preferredLanguage).toBe('hi');
  });
});
