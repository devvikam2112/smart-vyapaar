import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  addCustomBundle,
  deleteCustomBundle,
  getMerchantWorkspace,
} from '@/lib/db/repository';
import { customBundleInputSchema } from '@/lib/validation/inventory';

export async function GET(request: Request) {
  const guard = await requireApiSession(request);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  return NextResponse.json({ customBundles: workspace.customBundles });
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 40);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = customBundleInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid bundle details.' },
      { status: 400 }
    );
  }

  try {
    const bundle = await addCustomBundle(session.mode, session.id, parsed.data);
    return NextResponse.json({ bundle }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Select at least 2 valid products from your inventory to build a bundle.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiSession(request, 40);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const url = new URL(request.url);
  const bundleId = url.searchParams.get('id');
  if (!bundleId) {
    return NextResponse.json({ error: 'Bundle ID is required.' }, { status: 400 });
  }

  const removed = await deleteCustomBundle(session.mode, session.id, bundleId);
  if (!removed) {
    return NextResponse.json({ error: 'Custom bundle not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
