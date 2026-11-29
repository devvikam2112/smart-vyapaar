import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  buildCookieOptions,
  extractGoogleTokens,
  SESSION_COOKIE_NAME,
  signSessionPayload,
} from '@/lib/auth/session';
import { getMerchantWorkspace, recordActivity } from '@/lib/db/repository';
import { exportInventoryToGoogleSheet } from '@/lib/sheets/exporter';

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 15);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  if (session.mode !== 'google') {
    return NextResponse.json(
      {
        code: 'DEMO_MODE_SHEETS_BLOCKED',
        error:
          'Google Sheets export requires signing in with a real Google account. Use CSV Export in Demo Mode, or Continue with Google to connect Sheets.',
      },
      { status: 403 }
    );
  }

  const tokens = extractGoogleTokens(session);
  if (!tokens?.accessToken || !tokens.scope?.includes('spreadsheets')) {
    return NextResponse.json(
      {
        code: 'SHEETS_PERMISSION_REQUIRED',
        error: 'Please authorize Google Sheets access to export your inventory spreadsheet.',
        connectUrl: '/api/auth/google?scope=sheets&next=/inventory',
      },
      { status: 403 }
    );
  }

  const workspace = await getMerchantWorkspace(session.mode, session.id);

  try {
    const result = await exportInventoryToGoogleSheet({
      accessToken: tokens.accessToken,
      businessName: workspace.profile.businessName,
      items: workspace.items,
    });

    await recordActivity(
      session.mode,
      session.id,
      'sheets_exported',
      `Exported ${result.exportedCount} inventory records to Google Sheets.`
    );

    const updatedSession = {
      ...session,
      lastSheetUrl: result.spreadsheetUrl,
      lastSheetSyncedAt: new Date().toISOString(),
    };

    const res = NextResponse.json({ ok: true, ...result });
    res.cookies.set(
      SESSION_COOKIE_NAME,
      signSessionPayload(updatedSession),
      buildCookieOptions(undefined, request)
    );
    return res;
  } catch (err) {
    const message = (err as Error).message;
    if (message === 'SHEETS_REAUTH_REQUIRED') {
      return NextResponse.json(
        {
          code: 'SHEETS_PERMISSION_REQUIRED',
          error: 'Google Sheets permission expired. Please reconnect your Google account.',
          connectUrl: '/api/auth/google?scope=sheets&next=/inventory',
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Unable to export to Google Sheets right now. Please try CSV export or reconnect.' },
      { status: 502 }
    );
  }
}
