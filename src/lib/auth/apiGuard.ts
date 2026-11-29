import { NextResponse } from 'next/server';
import { getServerSession, type InternalSessionData } from '@/lib/auth/session';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';

export async function requireApiSession(
  request: Request,
  rateLimitMax = 90
): Promise<{ session: InternalSessionData } | { errorResponse: NextResponse }> {
  const session = await getServerSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Sign in with Google or launch Explore Demo.' },
        { status: 401 }
      ),
    };
  }

  const limit = checkRateLimit(getClientIdentifier(request, session.id), rateLimitMax, 60_000);
  if (!limit.allowed) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSeconds) },
        }
      ),
    };
  }

  return { session };
}
