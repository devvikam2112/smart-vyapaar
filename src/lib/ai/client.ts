import crypto from 'node:crypto';
import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from '@google/genai';
import { envConfig } from '@/lib/config/env';

interface CachedAiResponse {
  response: GenerateContentResponse;
  expiresAt: number;
}

const aiResponseCache = new Map<string, CachedAiResponse>();
const MAX_CACHE_ENTRIES = 100;
const CACHE_TTL_MS = 60_000;

function computeCacheKey(params: Omit<GenerateContentParameters, 'model'>): string {
  const serialized = JSON.stringify({ contents: params.contents, config: params.config });
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

function pruneCache(now: number): void {
  if (aiResponseCache.size < 40) return;
  for (const [k, v] of aiResponseCache.entries()) {
    if (now > v.expiresAt) aiResponseCache.delete(k);
  }
  while (aiResponseCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = aiResponseCache.keys().next().value;
    if (!oldest) break;
    aiResponseCache.delete(oldest);
  }
}

async function runWithAbortTimeout<T>(
  executor: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      executor(controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('Gemini API request timed out.'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Invokes Google Gemini with a bounded total latency budget (<8.5s) using AbortController cancellation,
 * 2-model ordered failover, and short-lived identical-request response caching.
 */
export async function generateGeminiWithFallback(
  params: Omit<GenerateContentParameters, 'model'>,
  opts?: { perModelTimeoutMs?: number; skipCache?: boolean }
): Promise<GenerateContentResponse> {
  const now = Date.now();
  const cacheKey = opts?.skipCache ? null : computeCacheKey(params);
  if (cacheKey) {
    const hit = aiResponseCache.get(cacheKey);
    if (hit && now < hit.expiresAt) {
      return hit.response;
    }
  }

  const ai = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
  const candidates = Array.from(
    new Set([envConfig.geminiModel, 'gemini-flash-lite-latest'])
  ).slice(0, 2);

  const timeouts = [opts?.perModelTimeoutMs ?? 4_500, 3_500];
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i];
    const timeoutMs = timeouts[i] ?? 3_500;
    try {
      const response = await runWithAbortTimeout(
        (abortSignal) =>
          ai.models.generateContent({
            ...params,
            model,
            config: {
              ...params.config,
              abortSignal,
            },
          }),
        timeoutMs
      );
      if (cacheKey) {
        pruneCache(Date.now());
        aiResponseCache.set(cacheKey, { response, expiresAt: Date.now() + CACHE_TTL_MS });
      }
      return response;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All Gemini models failed.');
}

/**
 * Clears cached Gemini responses (for deterministic test isolation).
 */
export function clearAiCacheForTests(): void {
  aiResponseCache.clear();
}
