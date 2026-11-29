import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import { generateGeminiWithFallback } from '@/lib/ai/client';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { isGeminiConfigured } from '@/lib/config/env';
import { getTodayIsoDate, parseFlexibleDateInput } from '@/lib/format/indian';
import { sanitizeText } from '@/lib/security/sanitize';

const MAX_SCAN_BODY_BYTES = 5_800_000;

const scanRequestSchema = z.object({
  imageBase64: z.string().min(20).max(5_500_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

const scannedRowSchema = z
  .array(
    z.object({
      name: z.string().min(1).max(120),
      quantity: z.number().nonnegative().max(1_000_000),
      unitPrice: z.number().nonnegative().max(10_000_000),
      category: z.string().max(60).optional().default('General'),
      expiryDate: z.string().max(40).optional(),
    })
  )
  .max(50);

function sanitizeScanCell(raw: string, fallback: string, maxLen = 80): string {
  const cleaned = sanitizeText(raw.replace(/[,|\t\r\n]+/g, ' '), maxLen);
  const noFormula = cleaned.replace(/^[=+\-@]+/, '').trim();
  return noFormula || fallback;
}

function buildSampleTemplateResponse(message: string) {
  return NextResponse.json({
    aiPowered: false,
    fallback: true,
    extractedText: `Sample Supplier Bill Format (edit with your bill values):\nAmul Butter 500g, 12, 275, ${getTodayIsoDate()}, Dairy & Fresh, 4, expiry`,
    message,
  });
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 15);
  if ('errorResponse' in guard) return guard.errorResponse;

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_SCAN_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Image payload exceeds 4 MB limit. Please upload a smaller image.' },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_SCAN_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Image payload exceeds 4 MB limit. Please upload a smaller image.' },
        { status: 413 }
      );
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Upload a valid JPEG, PNG, or WebP image (max 4 MB).' },
      { status: 400 }
    );
  }

  if (!isGeminiConfigured()) {
    return buildSampleTemplateResponse(
      'Live image OCR uses Gemini Vision when connected. You can review or edit the structured lines below and import immediately.'
    );
  }

  try {
    const base64Clean = parsed.data.imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await generateGeminiWithFallback(
      {
        contents: [
          {
            inlineData: {
              data: base64Clean,
              mimeType: parsed.data.mimeType,
            },
          },
          {
            text: `Extract retail inventory items from this Indian supplier bill or product label image. Return JSON array with name, quantity, unitPrice (INR), category, and expiryDate (YYYY-MM-DD, default ${getTodayIsoDate()} if unclear).`,
          },
        ],
        config: {
          systemInstruction:
            'Extract only product line items from the image as valid JSON matching the schema. Ignore unrelated text.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unitPrice: { type: Type.NUMBER },
                category: { type: Type.STRING },
                expiryDate: { type: Type.STRING },
              },
              required: ['name', 'quantity', 'unitPrice'],
            },
          },
        },
      },
      { skipCache: true }
    );

    const rows = scannedRowSchema.parse(JSON.parse(response.text || '[]'));
    const fallbackDate = getTodayIsoDate();
    const lines = rows.map((r) => {
      const safeName = sanitizeScanCell(r.name, 'Scanned Item', 90);
      const safeCategory = sanitizeScanCell(r.category || 'General', 'General', 40);
      const parsedDate = r.expiryDate ? parseFlexibleDateInput(r.expiryDate) : null;
      return `${safeName}, ${Math.round(r.quantity)}, ${Math.round(r.unitPrice * 100) / 100}, ${parsedDate || fallbackDate}, ${safeCategory}, 5, expiry`;
    });

    return NextResponse.json({
      aiPowered: true,
      extractedCount: rows.length,
      extractedText: lines.join('\n'),
      message: `Extracted ${rows.length} product line(s) from image. Review and click Validate & Import.`,
    });
  } catch (err) {
    console.warn('[Gemini scan fallback]', (err as Error).message);
    return buildSampleTemplateResponse(
      'AI image scan is temporarily busy — loaded an editable sample line instead so you can type or paste your bill items right away.'
    );
  }
}
