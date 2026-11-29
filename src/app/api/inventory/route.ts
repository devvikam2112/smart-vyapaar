import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  addBulkInventoryItems,
  addInventoryItem,
  buildLiveNotifications,
  getMerchantWorkspace,
} from '@/lib/db/repository';
import { buildAnalyticsBreakdown, calculateDashboardMetrics } from '@/lib/triage/engine';
import {
  inventoryItemInputSchema,
  parseStructuredInventoryText,
} from '@/lib/validation/inventory';

export async function GET(request: Request) {
  const guard = await requireApiSession(request);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id, {
    name: session.name,
    email: session.email,
  });

  const metrics = calculateDashboardMetrics(workspace.items);
  const analytics = buildAnalyticsBreakdown(workspace.items);
  const notifications = buildLiveNotifications(
    workspace.items,
    workspace.activities,
    workspace.dismissedNotificationIds
  );

  return NextResponse.json({
    profile: workspace.profile,
    items: workspace.items,
    customBundles: workspace.customBundles ?? [],
    metrics,
    analytics,
    activities: workspace.activities,
    notifications,
  });
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 60);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  // Bulk structured text / CSV paste mode
  if (typeof body.bulkText === 'string') {
    const parsedBulk = parseStructuredInventoryText(body.bulkText);
    if (parsedBulk.validItems.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid inventory rows found.',
          rowErrors: parsedBulk.errors,
        },
        { status: 400 }
      );
    }

    const created = await addBulkInventoryItems(
      session.mode,
      session.id,
      parsedBulk.validItems
    );

    return NextResponse.json(
      {
        createdCount: created.length,
        items: created,
        rowErrors: parsedBulk.errors,
      },
      { status: 201 }
    );
  }

  // Single item mode
  const parsed = inventoryItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please check your item fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const created = await addInventoryItem(session.mode, session.id, parsed.data);
  return NextResponse.json({ item: created }, { status: 201 });
}
