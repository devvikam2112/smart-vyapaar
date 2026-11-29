import { describe, expect, it } from 'vitest';
import {
  formatIndianDate,
  formatINR,
  parseFlexibleDateInput,
} from '@/lib/format/indian';
import {
  exportInventoryToCsv,
  inventoryItemInputSchema,
  parseStructuredInventoryText,
  sanitizeCsvCell,
  sanitizeText,
} from '@/lib/validation/inventory';
import type { InventoryItem } from '@/lib/types/domain';

describe('Indian Formatting & Date Parsing', () => {
  it('formats INR currency using Indian numbering system', () => {
    expect(formatINR(125000, true)).toBe('₹1,25,000');
    expect(formatINR(48.5)).toBe('₹48.50');
  });

  it('parses YYYY-MM-DD, DD/MM/YYYY, and DD-MM-YYYY into ISO format', () => {
    expect(parseFlexibleDateInput('2026-12-05')).toBe('2026-12-05');
    expect(parseFlexibleDateInput('05/12/2026')).toBe('2026-12-05');
    expect(parseFlexibleDateInput('5-12-2026')).toBe('2026-12-05');
    expect(formatIndianDate('2026-12-05')).toBe('05/12/2026');
  });

  it('rejects malformed or impossible calendar dates gracefully', () => {
    expect(parseFlexibleDateInput('2026-02-30')).toBeNull();
    expect(parseFlexibleDateInput('31/04/2026')).toBeNull();
    expect(parseFlexibleDateInput('not-a-date')).toBeNull();
    expect(formatIndianDate('invalid')).toBe('Invalid Date');
  });
});

describe('Input Validation & Injection Sanitization', () => {
  it('rejects negative quantities and negative unit prices', () => {
    const negQty = inventoryItemInputSchema.safeParse({
      name: 'Tata Salt',
      category: 'Staples',
      quantity: -5,
      unitPrice: 28,
      expiryOrRestockDate: '2026-12-15',
    });
    expect(negQty.success).toBe(false);

    const negPrice = inventoryItemInputSchema.safeParse({
      name: 'Tata Salt',
      category: 'Staples',
      quantity: 10,
      unitPrice: -10,
      expiryOrRestockDate: '2026-12-15',
    });
    expect(negPrice.success).toBe(false);
  });

  it('rejects malformed dates in item schema', () => {
    const badDate = inventoryItemInputSchema.safeParse({
      name: 'Milk',
      quantity: 5,
      unitPrice: 28,
      expiryOrRestockDate: '30/02/2026',
    });
    expect(badDate.success).toBe(false);
  });

  it('sanitizes HTML tags and script injection patterns', () => {
    const dirty = '<script>alert(1)</script>Amul Milk <img onerror=alert(2) src=x>';
    const clean = sanitizeText(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror=');
    expect(clean).toContain('Amul Milk');
  });

  it('neutralizes CSV formula injection characters', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
  });

  it('parses valid bulk lines and isolates malformed rows', () => {
    const bulk = [
      'Item Name, Quantity, Unit Price, Date',
      'Parle-G, 20, 10, 15/12/2026, Snacks, 5, expiry',
      'Bad Item, -4, 50, 15/12/2026',
      'Broken Date Item, 5, 50, 31/02/2026',
      'Only Two Cols, 10',
    ].join('\n');

    const res = parseStructuredInventoryText(bulk);
    expect(res.validItems).toHaveLength(1);
    expect(res.validItems[0].name).toBe('Parle-G');
    expect(res.errors).toHaveLength(3);
  });

  it('exports CSV cleanly with safe headers', () => {
    const sample: InventoryItem[] = [
      {
        id: '1',
        name: '=MaliciousItem',
        category: 'Snacks',
        quantity: 5,
        unitPrice: 20,
        expiryOrRestockDate: '2026-12-20',
        dateType: 'expiry',
        minThreshold: 2,
        createdAt: '2026-11-29T00:00:00Z',
        updatedAt: '2026-11-29T00:00:00Z',
      },
    ];
    const csv = exportInventoryToCsv(sample);
    expect(csv).toContain("'=MaliciousItem");
    expect(csv.split('\n')).toHaveLength(2);
  });
});
