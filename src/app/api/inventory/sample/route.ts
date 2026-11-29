import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { seedSampleStoreForMerchant } from '@/lib/db/repository';

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 20);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const res = await seedSampleStoreForMerchant(session.mode, session.id);
  return NextResponse.json({
    ok: true,
    addedCount: res.addedCount,
    totalCount: res.items.length,
    message:
      res.addedCount > 0
        ? `Added ${res.addedCount} curated sample store product(s) to your register.`
        : 'Sample store products are already present in your register.',
  });
}
