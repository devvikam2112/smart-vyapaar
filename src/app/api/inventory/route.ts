import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { PIN_UNLOCK_COOKIE_NAME, verifyPinUnlockToken } from '@/lib/auth/session';
import {
  addBulkInventoryItems,
  addInventoryItem,
  buildLiveNotifications,
  getMerchantWorkspace,
} from '@/lib/db/repository';
import {
  buildAnalyticsBreakdown,
  calculateDashboardMetrics,
  runDeterministicTriage,
} from '@/lib/triage/engine';
import {
  inventoryItemInputSchema,
  MAX_BULK_TEXT_CHARS,
  parseStructuredInventoryText,
} from '@/lib/validation/inventory';

const MAX_BODY_BYTES = 120_000;

export async function GET(request: Request) {
  const guard = await requireApiSession(request, 90, { allowWhenPinLocked: true });
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id, {
    name: session.name,
    email: session.email,
  });

  const hasSecurityPin = Boolean(workspace.pinHash);
  const cookieStore = await cookies();
  const pinLocked = hasSecurityPin
    ? !verifyPinUnlockToken(cookieStore.get(PIN_UNLOCK_COOKIE_NAME)?.value, session.id)
    : false;

  // Never expose inventory, sales, notifications, or AI triage data while Counter PIN is locked
  if (pinLocked) {
    return NextResponse.json({
      profile: {
        id: workspace.profile.id,
        businessName: workspace.profile.businessName,
        businessCategory: workspace.profile.businessCategory,
        ownerName: workspace.profile.ownerName,
        shopLocation: workspace.profile.shopLocation,
        preferredLanguage: workspace.profile.preferredLanguage,
        currency: workspace.profile.currency,
        taxIdType: 'none',
        taxIdVerified: false,
        updatedAt: workspace.profile.updatedAt,
      },
      items: [],
      customBundles: [],
      metrics: null,
      analytics: null,
      activities: [],
      notifications: [],
      triage: null,
      hasSecurityPin: true,
      pinLocked: true,
    });
  }

  const triage = runDeterministicTriage(workspace.items);
  const metrics = calculateDashboardMetrics(workspace.items);
  const analytics = buildAnalyticsBreakdown(workspace.items);
  const notifications = buildLiveNotifications(
    workspace.items,
    workspace.activities,
    workspace.dismissedNotificationIds,
    triage
  );

  return NextResponse.json({
    profile: workspace.profile,
    items: workspace.items,
    customBundles: workspace.customBundles ?? [],
    metrics,
    analytics,
    activities: workspace.activities,
    notifications,
    triage,
    hasSecurityPin,
    pinLocked: false,
  });
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 60);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Request payload is too large. Keep bulk imports under 150 rows.' },
      { status: 413 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Request payload is too large. Keep bulk imports under 150 rows.' },
        { status: 413 }
      );
    }
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (typeof body.bulkText === 'string') {
    if (body.bulkText.length > MAX_BULK_TEXT_CHARS) {
      return NextResponse.json(
        { error: 'Bulk paste exceeds 50,000 character limit. Split into smaller batches.' },
        { status: 413 }
      );
    }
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

    const created = await addBulkInventoryItems(session.mode, session.id, parsedBulk.validItems);
    return NextResponse.json(
      {
        createdCount: created.length,
        items: created,
        rowErrors: parsedBulk.errors,
      },
      { status: 201 }
    );
  }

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
