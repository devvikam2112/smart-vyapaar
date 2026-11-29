import { describe, expect, it } from 'vitest';
import {
  buildAnalyticsBreakdown,
  calculateDashboardMetrics,
  classifyItemStatus,
  runDeterministicTriage,
} from '@/lib/triage/engine';
import type { InventoryItem } from '@/lib/types/domain';

const REF_DATE = new Date('2026-11-29T06:00:00.000Z'); // IST 2026-11-29

function makeItem(overrides: Partial<InventoryItem>): InventoryItem {
  return {
    id: 'i-1',
    name: 'Test Product',
    category: 'Grocery',
    quantity: 15,
    unitPrice: 100,
    expiryOrRestockDate: '2026-12-30',
    dateType: 'expiry',
    minThreshold: 5,
    createdAt: REF_DATE.toISOString(),
    updatedAt: REF_DATE.toISOString(),
    ...overrides,
  };
}

describe('Deterministic Stock Triage & Dashboard Math', () => {
  it('detects near-expiry, expired, low-stock, and overstocked items accurately', () => {
    const expired = makeItem({ id: 'e1', expiryOrRestockDate: '2026-11-27' });
    const nearExpiry = makeItem({ id: 'n1', expiryOrRestockDate: '2026-12-01' });
    const lowStock = makeItem({ id: 'l1', quantity: 2, minThreshold: 10, dateType: 'restock' });
    const overstock = makeItem({ id: 'o1', quantity: 90, minThreshold: 10, maxThreshold: 40 });
    const healthy = makeItem({ id: 'h1', quantity: 20, minThreshold: 5, expiryOrRestockDate: '2027-02-01' });

    expect(classifyItemStatus(expired, REF_DATE)).toBe('expired');
    expect(classifyItemStatus(nearExpiry, REF_DATE)).toBe('near_expiry');
    expect(classifyItemStatus(lowStock, REF_DATE)).toBe('low_stock');
    expect(classifyItemStatus(overstock, REF_DATE)).toBe('overstock');
    expect(classifyItemStatus(healthy, REF_DATE)).toBe('normal');
  });

  it('calculates dashboard valuation and counts directly from live items', () => {
    const items = [
      makeItem({ id: '1', quantity: 10, unitPrice: 50, expiryOrRestockDate: '2026-12-01' }), // 500, near expiry
      makeItem({ id: '2', quantity: 2, unitPrice: 100, minThreshold: 8, dateType: 'restock' }), // 200, low stock
      makeItem({ id: '3', quantity: 60, unitPrice: 20, minThreshold: 5, maxThreshold: 40 }), // 1200, overstock
    ];

    const metrics = calculateDashboardMetrics(items, REF_DATE);
    expect(metrics.totalProducts).toBe(3);
    expect(metrics.totalQuantity).toBe(72);
    expect(metrics.totalValuation).toBe(1900);
    expect(metrics.expiringCount).toBe(1);
    expect(metrics.lowStockCount).toBe(1);
    expect(metrics.overstockCount).toBe(1);
  });

  it('generates Urgent Clearance, Restock Alerts, and Smart Bundling combos', () => {
    const items = [
      makeItem({
        id: 'milk',
        name: 'Amul Milk',
        category: 'Dairy',
        quantity: 20,
        unitPrice: 30,
        expiryOrRestockDate: '2026-12-01',
      }),
      makeItem({
        id: 'salt',
        name: 'Tata Salt',
        category: 'Staples',
        quantity: 2,
        unitPrice: 28,
        minThreshold: 12,
        dateType: 'restock',
      }),
      makeItem({
        id: 'tea',
        name: 'Tata Tea',
        category: 'Beverages',
        quantity: 25,
        unitPrice: 200,
        minThreshold: 8,
        expiryOrRestockDate: '2027-03-01',
      }),
    ];

    const report = runDeterministicTriage(items, REF_DATE);
    expect(report.urgentClearance).toHaveLength(1);
    expect(report.urgentClearance[0].itemId).toBe('milk');
    expect(report.urgentClearance[0].suggestedDiscountPercent).toBe(35);
    expect(report.urgentClearance[0].discountedPrice).toBe(19.5);

    expect(report.restockAlerts).toHaveLength(1);
    expect(report.restockAlerts[0].itemId).toBe('salt');
    expect(report.restockAlerts[0].recommendedReorderQty).toBe(34);

    expect(report.smartBundling.length).toBeGreaterThanOrEqual(1);
    const bundle = report.smartBundling[0];
    expect(bundle.suggestedBundlePrice).toBeLessThan(bundle.originalTotal);
  });

  it('computes analytics category and expiry distributions accurately', () => {
    const items = [
      makeItem({ id: '1', category: 'Dairy', quantity: 10, unitPrice: 30, expiryOrRestockDate: '2026-12-01' }),
      makeItem({ id: '2', category: 'Snacks', quantity: 5, unitPrice: 20, expiryOrRestockDate: '2026-12-05' }),
    ];
    const analytics = buildAnalyticsBreakdown(items, REF_DATE);
    expect(analytics.categoryDistribution[0].category).toBe('Dairy');
    expect(analytics.categoryDistribution[0].valuation).toBe(300);
    expect(analytics.expiryBuckets.find((b) => b.label === '0–3 Days')?.count).toBe(1);
    expect(analytics.expiryBuckets.find((b) => b.label === '4–7 Days')?.count).toBe(1);
  });
});
