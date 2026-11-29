import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { getMerchantWorkspace } from '@/lib/db/repository';
import { generateVyapaarChatReply } from '@/lib/ai/chat';
import { sanitizeText } from '@/lib/validation/inventory';

const chatRequestSchema = z.object({
  message: z
    .string()
    .transform((v) => sanitizeText(v, 500))
    .refine((v) => v.length >= 1, 'Please type a question.'),
  language: z.enum(['en', 'hi', 'mr']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1200),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 50);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid chat message.' },
      { status: 400 }
    );
  }

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const result = await generateVyapaarChatReply({
    message: parsed.data.message,
    history: parsed.data.history,
    items: workspace.items,
    customBundles: workspace.customBundles ?? [],
    profile: workspace.profile,
    language: parsed.data.language,
  });

  return NextResponse.json(result);
}
