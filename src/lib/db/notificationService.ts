import { formatIndianDate } from '@/lib/format/indian';
import { runDeterministicTriage } from '@/lib/triage/engine';
import type {
  ActivityLog,
  InventoryItem,
  NotificationItem,
  TriageReport,
} from '@/lib/types/domain';

/**
 * Derives actionable in-app notifications from live triage results and recent store activity,
 * reusing any precomputed triage report to avoid redundant calculation.
 */
export function buildLiveNotifications(
  items: InventoryItem[],
  activities: ActivityLog[],
  dismissedIds: string[] = [],
  precomputedTriage?: TriageReport
): NotificationItem[] {
  const triage = precomputedTriage ?? runDeterministicTriage(items);
  const alerts: NotificationItem[] = [];
  const dismissed = new Set(dismissedIds);

  for (const c of triage.urgentClearance) {
    const id = `notif-clr-${c.itemId}`;
    alerts.push({
      id,
      title:
        c.daysUntilExpiry !== null && c.daysUntilExpiry <= 7
          ? `Expiry Alert: ${c.itemName}`
          : `Overstock Alert: ${c.itemName}`,
      message: `${c.reasons[0]} Suggested ${c.suggestedDiscountPercent}% promo.`,
      severity: c.priority === 'critical' ? 'critical' : 'warning',
      category: c.daysUntilExpiry !== null && c.daysUntilExpiry <= 14 ? 'expiry' : 'overstock',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: `/promos?itemId=${encodeURIComponent(c.itemId)}`,
    });
  }

  for (const r of triage.restockAlerts) {
    const id = `notif-rst-${r.itemId}`;
    alerts.push({
      id,
      title: `Restock Needed: ${r.itemName}`,
      message: `${r.explanation} Order ~${r.recommendedReorderQty} units.`,
      severity: r.priority === 'critical' ? 'critical' : 'warning',
      category: 'stock',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: '/intelligence',
    });
  }

  if (triage.smartBundling.length > 0) {
    const id = 'notif-bundle-ready';
    alerts.push({
      id,
      title: `${triage.smartBundling.length} Smart Bundle Offer(s) Ready`,
      message: `Boost counter sales with "${triage.smartBundling[0].title}".`,
      severity: 'info',
      category: 'promo',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: '/promos',
    });
  }

  const latestAct = activities[0];
  if (latestAct) {
    const id = `notif-act-${latestAct.id}`;
    alerts.push({
      id,
      title: 'Latest Store Activity',
      message: `${latestAct.summary} (${formatIndianDate(latestAct.timestamp.slice(0, 10))})`,
      severity: 'success',
      category: 'activity',
      read: dismissed.has(id),
      createdAt: latestAct.timestamp,
      actionHref: '/inventory',
    });
  }

  return alerts;
}
