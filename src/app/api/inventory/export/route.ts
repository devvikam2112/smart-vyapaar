import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { getMerchantWorkspace } from '@/lib/db/repository';
import { exportInventoryToCsv } from '@/lib/validation/inventory';

export async function GET(request: Request) {
  const guard = await requireApiSession(request);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const csv = exportInventoryToCsv(workspace.items);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="smartvyapaar-inventory.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
