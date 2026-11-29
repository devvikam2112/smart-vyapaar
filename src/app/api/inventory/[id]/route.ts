import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import {
  adjustInventoryStock,
  deleteInventoryItem,
  updateInventoryItem,
} from '@/lib/db/repository';
import { inventoryItemInputSchema, stockAdjustmentSchema } from '@/lib/validation/inventory';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiSession(request, 60);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = inventoryItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please check the updated values.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const updated = await updateInventoryItem(session.mode, session.id, id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: 'Inventory item not found.' }, { status: 404 });
  }

  return NextResponse.json({ item: updated });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiSession(request, 90);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = stockAdjustmentSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Invalid stock adjustment input.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const result = await adjustInventoryStock(
    session.mode,
    session.id,
    id,
    parsed.data.action,
    parsed.data.amount
  );

  if (result.error || !result.item) {
    return NextResponse.json(
      { error: result.error || 'Could not update stock.' },
      { status: result.status ?? 400 }
    );
  }

  return NextResponse.json({
    item: result.item,
    lowStockTriggered: result.item.quantity <= result.item.minThreshold,
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiSession(request, 60);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;
  const { id } = await context.params;

  const deleted = await deleteInventoryItem(session.mode, session.id, id);
  if (!deleted) {
    return NextResponse.json({ error: 'Inventory item not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
