import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';
import { envConfig } from '@/lib/config/env';

async function withTimeout<T>(promise: Promise<T>, timeoutMs = 12_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini API request timed out.')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Invokes Google Gemini with ordered model fallbacks (e.g. handling temporary 503 high demand
 * or deprecated model IDs cleanly before dropping back to deterministic retail logic).
 */
export async function generateGeminiWithFallback(
  params: Omit<GenerateContentParameters, 'model'>,
  timeoutMs = 12_000
): Promise<GenerateContentResponse> {
  const ai = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
  const candidates = Array.from(
    new Set([envConfig.geminiModel, 'gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-flash-latest'])
  );

  let lastError: unknown;
  for (const model of candidates) {
    try {
      return await withTimeout(ai.models.generateContent({ ...params, model }), timeoutMs);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Gemini models failed.');
}
