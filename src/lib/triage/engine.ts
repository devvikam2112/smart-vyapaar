import { daysBetweenDates, formatIndianDate, formatINR } from '@/lib/format/indian';
import type {
  ClearanceRecommendation,
  DashboardMetrics,
  InventoryItem,
  InventoryStatus,
  PriorityLevel,
  RestockRecommendation,
  SmartBundleRecommendation,
  TriageReport,
} from '@/lib/types/domain';

/**
 * Computes the overstock ceiling for an SKU using its explicit maxThreshold or 5x safety floor (min 40).
 */
export function getOverstockThreshold(item: InventoryItem): number {
  if (typeof item.maxThreshold === 'number' && item.maxThreshold > 0) {
    return item.maxThreshold;
  }
  return Math.max(item.minThreshold * 5, 40);
}

/**
 * Classifies a single inventory item deterministically by expiry window, minimum threshold, and ceiling.
 */
export function classifyItemStatus(
  item: InventoryItem,
  referenceDate: Date = new Date()
): InventoryStatus {
  const days =
    item.dateType === 'expiry' ? daysBetweenDates(item.expiryOrRestockDate, referenceDate) : null;

  if (days !== null && days < 0) return 'expired';
  if (days !== null && days <= 7) return 'near_expiry';
  if (item.quantity <= item.minThreshold) return 'low_stock';
  if (item.quantity >= getOverstockThreshold(item)) return 'overstock';
  return 'normal';
}

/**
 * Computes accurate aggregate retail KPIs without double-counting items that are both expiring and low-stock.
 */
export function calculateDashboardMetrics(
  items: InventoryItem[],
  referenceDate: Date = new Date()
): DashboardMetrics {
  let totalQuantity = 0;
  let totalValuation = 0;
  let expiringCount = 0;
  let expiredCount = 0;
  let lowStockCount = 0;
  let overstockCount = 0;
  let healthyCount = 0;
  let clearanceOpportunityValue = 0;
  let restockRecommendedCount = 0;

  for (const item of items) {
    totalQuantity += item.quantity;
    const itemValue = item.quantity * item.unitPrice;
    totalValuation += itemValue;

    const status = classifyItemStatus(item, referenceDate);
    if (status === 'expired') {
      expiredCount += 1;
      expiringCount += 1;
    } else if (status === 'near_expiry') {
      expiringCount += 1;
      clearanceOpportunityValue += itemValue * 0.75;
    } else if (status === 'overstock') {
      overstockCount += 1;
      clearanceOpportunityValue += itemValue * 0.4;
    }

    const isLow = item.quantity <= item.minThreshold;
    if (isLow) {
      lowStockCount += 1;
      restockRecommendedCount += 1;
    }

    if (status === 'normal' && !isLow) {
      healthyCount += 1;
    }
  }

  return {
    totalProducts: items.length,
    totalQuantity,
    totalValuation: Math.round(totalValuation * 100) / 100,
    healthyCount,
    expiringCount,
    expiredCount,
    lowStockCount,
    overstockCount,
    clearanceOpportunityValue: Math.round(clearanceOpportunityValue),
    restockRecommendedCount,
  };
}

function getDiscountForUrgency(daysUntilExpiry: number | null, isOverstock: boolean): number {
  if (daysUntilExpiry !== null) {
    if (daysUntilExpiry <= 0) return 50;
    if (daysUntilExpiry <= 3) return 35;
    if (daysUntilExpiry <= 7) return 25;
    if (daysUntilExpiry <= 14) return 15;
  }
  return isOverstock ? 15 : 10;
}

function buildBundlePairs(
  items: InventoryItem[],
  clearanceIds: Set<string>
): SmartBundleRecommendation[] {
  if (items.length < 2) return [];

  const clearanceOrOverstock = items.filter(
    (item) => clearanceIds.has(item.id) || item.quantity >= getOverstockThreshold(item)
  );
  const popularOrHealthy = items.filter(
    (item) => !clearanceIds.has(item.id) && item.quantity > item.minThreshold
  );

  const bundles: SmartBundleRecommendation[] = [];
  const usedPairs = new Set<string>();

  const candidateLeft = clearanceOrOverstock.length > 0 ? clearanceOrOverstock : items;
  const candidateRight = popularOrHealthy.length > 0 ? popularOrHealthy : items;

  for (const primary of candidateLeft) {
    if (bundles.length >= 4) break;

    const partner =
      candidateRight.find(
        (other) =>
          other.id !== primary.id &&
          other.category !== primary.category &&
          !usedPairs.has([primary.id, other.id].sort().join('::'))
      ) ??
      candidateRight.find(
        (other) =>
          other.id !== primary.id && !usedPairs.has([primary.id, other.id].sort().join('::'))
      );

    if (!partner) continue;

    const pairKey = [primary.id, partner.id].sort().join('::');
    usedPairs.add(pairKey);

    const originalTotal = Math.round((primary.unitPrice + partner.unitPrice) * 100) / 100;
    const discountPercent = clearanceIds.has(primary.id) ? 15 : 10;
    const suggestedBundlePrice = Math.max(
      1,
      Math.round(originalTotal * (1 - discountPercent / 100))
    );

    bundles.push({
      id: `bundle-${primary.id}-${partner.id}`,
      title: `${primary.name} + ${partner.name} Value Combo`,
      itemIds: [primary.id, partner.id],
      itemNames: [primary.name, partner.name],
      reason: clearanceIds.has(primary.id)
        ? `Pairs urgent/excess "${primary.name}" with fast-moving "${partner.name}" to accelerate shelf sell-through.`
        : `Complementary pairing across ${primary.category} and ${partner.category} increases average basket size.`,
      originalTotal,
      suggestedBundlePrice,
      discountPercent,
      potentialBenefit: `Saves customer ${formatINR(originalTotal - suggestedBundlePrice)} while clearing ${primary.name} stock.`,
      source: 'deterministic',
    });
  }

  return bundles;
}

/**
 * Classifies merchant inventory deterministically into three buckets:
 * Urgent Clearance (near-expiry/overstock/slow-moving), Restock Alerts, and Smart Bundling combos.
 */
export function runDeterministicTriage(
  items: InventoryItem[],
  referenceDate: Date = new Date()
): TriageReport {
  const urgentClearance: ClearanceRecommendation[] = [];
  const restockAlerts: RestockRecommendation[] = [];

  for (const item of items) {
    const days =
      item.dateType === 'expiry'
        ? daysBetweenDates(item.expiryOrRestockDate, referenceDate)
        : null;
    const overstockThreshold = getOverstockThreshold(item);
    const isOverstock = item.quantity >= overstockThreshold;
    const isNearExpiry = days !== null && days <= 14;
    const isSlowMoving =
      typeof item.dailySalesRate === 'number' &&
      item.dailySalesRate > 0 &&
      item.quantity / item.dailySalesRate > 30;

    if (isNearExpiry || isOverstock || (isSlowMoving && item.quantity > item.minThreshold * 2)) {
      const reasons: string[] = [];
      let priority: PriorityLevel = 'medium';

      if (days !== null && days < 0) {
        reasons.push(
          `Expired ${Math.abs(days)} day(s) ago (${formatIndianDate(item.expiryOrRestockDate)}). Remove from shelf immediately.`
        );
        priority = 'critical';
      } else if (days !== null && days === 0) {
        reasons.push('Expires today — immediate same-day clearance required.');
        priority = 'critical';
      } else if (days !== null && days <= 3) {
        reasons.push(`Expires in ${days} day(s) on ${formatIndianDate(item.expiryOrRestockDate)}.`);
        priority = 'critical';
      } else if (days !== null && days <= 7) {
        reasons.push(
          `Approaching expiry in ${days} days (${formatIndianDate(item.expiryOrRestockDate)}).`
        );
        priority = 'high';
      } else if (days !== null && days <= 14) {
        reasons.push(`Short shelf window (${days} days remaining).`);
      }

      if (isOverstock) {
        reasons.push(
          `Excess stock: ${item.quantity} units vs normal ceiling of ${overstockThreshold}.`
        );
        if (priority === 'medium') priority = 'high';
      }

      if (isSlowMoving && item.dailySalesRate) {
        reasons.push(
          `Slow sell-through (~${item.dailySalesRate}/day; ~${Math.round(item.quantity / item.dailySalesRate)} days of stock).`
        );
      }

      const suggestedDiscountPercent =
        days !== null && days < 0 ? 0 : getDiscountForUrgency(days, isOverstock);
      const discountedPrice =
        suggestedDiscountPercent > 0
          ? Math.round(item.unitPrice * (1 - suggestedDiscountPercent / 100) * 100) / 100
          : 0;
      const estimatedRecoveryValue = Math.round(discountedPrice * item.quantity);

      const recommendedAction =
        days !== null && days < 0
          ? 'Quarantine / remove expired stock from counter and log write-off.'
          : days !== null && days <= 3
            ? `Run ${suggestedDiscountPercent}% flash WhatsApp clearance & counter-front placement today.`
            : `Promote a ${suggestedDiscountPercent}% neighborhood offer or bundle deal this week.`;

      urgentClearance.push({
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        expiryDate: item.expiryOrRestockDate,
        daysUntilExpiry: days,
        priority,
        reasons,
        recommendedAction,
        suggestedDiscountPercent,
        discountedPrice,
        estimatedRecoveryValue,
        source: 'deterministic',
      });
    }

    if (item.quantity <= item.minThreshold) {
      const priority: PriorityLevel =
        item.quantity === 0 || item.quantity <= Math.floor(item.minThreshold * 0.4)
          ? 'critical'
          : 'high';
      const targetLevel = Math.max(item.minThreshold * 3, item.minThreshold + 10);
      const recommendedReorderQty = Math.max(1, targetLevel - item.quantity);
      const estimatedCost = Math.round(recommendedReorderQty * item.unitPrice);

      restockAlerts.push({
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        currentQuantity: item.quantity,
        minThreshold: item.minThreshold,
        recommendedReorderQty,
        estimatedCost,
        priority,
        explanation:
          item.quantity === 0
            ? `Out of stock (0 units). Minimum safe threshold is ${item.minThreshold} units.`
            : `Only ${item.quantity} unit(s) left, below your minimum threshold of ${item.minThreshold}.`,
        source: 'deterministic',
      });
    }
  }

  const priorityRank: Record<PriorityLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  urgentClearance.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  restockAlerts.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const clearanceIds = new Set(urgentClearance.map((c) => c.itemId));
  const smartBundling = buildBundlePairs(items, clearanceIds);

  const insights: string[] = [];
  if (urgentClearance.length > 0) {
    const recoverySum = urgentClearance.reduce((acc, c) => acc + c.estimatedRecoveryValue, 0);
    insights.push(
      `${urgentClearance.length} item(s) need clearance attention; targeted discounts can recover ~${formatINR(recoverySum, true)}.`
    );
  }
  if (restockAlerts.length > 0) {
    insights.push(
      `${restockAlerts.length} item(s) are at or below minimum stock levels and need supplier replenishment.`
    );
  }
  if (smartBundling.length > 0) {
    insights.push(
      `${smartBundling.length} Smart Bundle combo(s) ready to pair slow/excess items with fast movers.`
    );
  }
  if (insights.length === 0) {
    insights.push('Inventory health looks balanced — no immediate expiry or stockout risks detected.');
  }

  return {
    generatedAt: referenceDate.toISOString(),
    aiPowered: false,
    aiSummary: insights.join(' '),
    urgentClearance,
    restockAlerts,
    smartBundling,
    insights,
  };
}

export interface AnalyticsBreakdown {
  categoryDistribution: Array<{
    category: string;
    count: number;
    totalUnits: number;
    valuation: number;
  }>;
  expiryBuckets: Array<{ label: string; count: number; valuation: number }>;
  stockHealth: Array<{ status: string; count: number }>;
}

/**
 * Aggregates category valuation, expiry windows, and stock health distributions for visual analytics.
 */
export function buildAnalyticsBreakdown(
  items: InventoryItem[],
  referenceDate: Date = new Date()
): AnalyticsBreakdown {
  const categoryMap = new Map<string, { count: number; totalUnits: number; valuation: number }>();
  const bucketMap = new Map<string, { count: number; valuation: number }>([
    ['Expired', { count: 0, valuation: 0 }],
    ['0–3 Days', { count: 0, valuation: 0 }],
    ['4–7 Days', { count: 0, valuation: 0 }],
    ['8–30 Days', { count: 0, valuation: 0 }],
    ['30+ Days / Restock', { count: 0, valuation: 0 }],
  ]);

  const healthCounts: Record<InventoryStatus, number> = {
    normal: 0,
    near_expiry: 0,
    expired: 0,
    low_stock: 0,
    overstock: 0,
  };

  for (const item of items) {
    const valuation = item.quantity * item.unitPrice;
    const prev = categoryMap.get(item.category) ?? { count: 0, totalUnits: 0, valuation: 0 };
    categoryMap.set(item.category, {
      count: prev.count + 1,
      totalUnits: prev.totalUnits + item.quantity,
      valuation: Math.round((prev.valuation + valuation) * 100) / 100,
    });

    const status = classifyItemStatus(item, referenceDate);
    healthCounts[status] += 1;

    const days =
      item.dateType === 'expiry' ? daysBetweenDates(item.expiryOrRestockDate, referenceDate) : null;
    let bucketKey = '30+ Days / Restock';
    if (days !== null) {
      if (days < 0) bucketKey = 'Expired';
      else if (days <= 3) bucketKey = '0–3 Days';
      else if (days <= 7) bucketKey = '4–7 Days';
      else if (days <= 30) bucketKey = '8–30 Days';
    }
    const bucket = bucketMap.get(bucketKey)!;
    bucket.count += 1;
    bucket.valuation = Math.round((bucket.valuation + valuation) * 100) / 100;
  }

  return {
    categoryDistribution: Array.from(categoryMap.entries())
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.valuation - a.valuation),
    expiryBuckets: Array.from(bucketMap.entries()).map(([label, data]) => ({ label, ...data })),
    stockHealth: [
      { status: 'Healthy Stock', count: healthCounts.normal },
      { status: 'Near Expiry', count: healthCounts.near_expiry },
      { status: 'Low Stock', count: healthCounts.low_stock },
      { status: 'Overstocked', count: healthCounts.overstock },
      { status: 'Expired', count: healthCounts.expired },
    ],
  };
}
