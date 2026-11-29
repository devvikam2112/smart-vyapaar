interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 2_000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function pruneExpiredBuckets(now: number): void {
  if (buckets.size < 250) return;
  for (const [key, entry] of buckets.entries()) {
    if (now > entry.resetAt) {
      buckets.delete(key);
    }
  }
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

/**
 * Fixed-window rate limiter with bounded memory and expired-bucket eviction.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 60,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const safeKey = key.slice(0, 160);
  const existing = buckets.get(safeKey);

  if (!existing || now > existing.resetAt) {
    buckets.set(safeKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

/**
 * Resolves rate-limit bucket key from authenticated user ID or rightmost proxy-appended client IP.
 */
export function getClientIdentifier(request: Request, userId?: string): string {
  if (userId) return `user:${userId.slice(0, 80)}`;
  const forwardedHeader = request.headers.get('x-forwarded-for');
  const forwardedParts = forwardedHeader
    ? forwardedHeader
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const realIp = request.headers.get('x-real-ip')?.trim();
  const ip =
    (forwardedParts.length > 0 ? forwardedParts[forwardedParts.length - 1] : undefined) ||
    realIp ||
    'local';
  return `ip:${ip.slice(0, 64)}`;
}

/**
 * Clears in-memory rate-limit buckets (intended strictly for deterministic unit tests).
 */
export function resetRateLimiterForTests(): void {
  buckets.clear();
}
