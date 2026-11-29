import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { envConfig, isGeminiConfigured } from '@/lib/config/env';
import { getTodayIsoDate } from '@/lib/format/indian';

const scanRequestSchema = z.object({
  imageBase64: z.string().min(20).max(5_500_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

const scannedRowSchema = z.array(
  z.object({
    name: z.string(),
    quantity: z.number().nonnegative(),
    unitPrice: z.number().nonnegative(),
    category: z.string().optional().default('General'),
    expiryDate: z.string().optional(),
  })
);

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 15);
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Upload a valid JPEG, PNG, or WebP image (max 4 MB).' }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json({
      aiPowered: false,
      extractedText:
        `Sample Supplier Bill Format (edit with your bill values):\nAmul Butter 500g, 12, 275, ${getTodayIsoDate()}, Dairy & Fresh, 4, expiry`,
      message:
        'Live image OCR uses Gemini Vision when connected. You can review or edit the structured lines below and import immediately.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
    const base64Clean = parsed.data.imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: envConfig.geminiModel,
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
    });

    const rows = scannedRowSchema.parse(JSON.parse(response.text || '[]'));
    const lines = rows.map(
      (r) =>
        `${r.name}, ${r.quantity}, ${r.unitPrice}, ${r.expiryDate || getTodayIsoDate()}, ${
          r.category || 'General'
        }, 5, expiry`
    );

    return NextResponse.json({
      aiPowered: true,
      extractedCount: rows.length,
      extractedText: lines.join('\n'),
      message: `Extracted ${rows.length} product line(s) from image. Review and click Validate & Import.`,
    });
  } catch (err) {
    console.warn('[Gemini scan fallback]', (err as Error).message);
    return NextResponse.json(
      { error: 'Could not read items from this image. Try a clearer photo or paste rows manually.' },
      { status: 422 }
    );
  }
}
