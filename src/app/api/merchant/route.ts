import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  buildLiveNotifications,
  dismissNotification,
  getMerchantWorkspace,
  updateMerchantProfile,
} from '@/lib/db/repository';
import { merchantPatchSchema, merchantProfileSchema } from '@/lib/validation/inventory';

export async function GET(request: Request) {
  const guard = await requireApiSession(request);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const notifications = buildLiveNotifications(
    workspace.items,
    workspace.activities,
    workspace.dismissedNotificationIds
  );

  return NextResponse.json({ profile: workspace.profile, notifications });
}

export async function PUT(request: Request) {
  const guard = await requireApiSession(request, 30);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = merchantProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid profile details.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const profile = await updateMerchantProfile(session.mode, session.id, parsed.data);
  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const guard = await requireApiSession(request, 60);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = merchantPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid patch payload.' },
      { status: 400 }
    );
  }

  if (parsed.data.dismissNotificationId) {
    await dismissNotification(session.mode, session.id, parsed.data.dismissNotificationId);
  }

  if (parsed.data.preferredLanguage) {
    const ws = await getMerchantWorkspace(session.mode, session.id);
    await updateMerchantProfile(session.mode, session.id, {
      ...ws.profile,
      preferredLanguage: parsed.data.preferredLanguage,
    });
  }

  return NextResponse.json({ ok: true });
}
