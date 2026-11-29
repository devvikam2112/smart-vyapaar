import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { verifyTaxIdentifier } from '@/lib/validation/taxId';

const taxVerifySchema = z.object({
  type: z.enum(['gstin', 'pan']),
  value: z.string().trim().min(1, 'Enter a GSTIN or PAN number to verify.'),
});

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientIdentifier(request), 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many verification checks.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = taxVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid verification input.' },
      { status: 400 }
    );
  }

  const result = verifyTaxIdentifier(parsed.data.type, parsed.data.value);
  return NextResponse.json({ verification: result });
}
