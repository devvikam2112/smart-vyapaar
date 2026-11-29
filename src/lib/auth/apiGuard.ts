import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getServerSession,
  PIN_UNLOCK_COOKIE_NAME,
  type InternalSessionData,
  verifyPinUnlockToken,
} from '@/lib/auth/session';
import { getMerchantWorkspace } from '@/lib/db/repository';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';

export interface ApiGuardOptions {
  allowWhenPinLocked?: boolean;
}

export async function requireApiSession(
  request: Request,
  rateLimitMax = 90,
  options: ApiGuardOptions = {}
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

  if (!options.allowWhenPinLocked) {
    const workspace = await getMerchantWorkspace(session.mode, session.id);
    if (workspace.pinHash) {
      const cookieStore = await cookies();
      const unlocked = verifyPinUnlockToken(
        cookieStore.get(PIN_UNLOCK_COOKIE_NAME)?.value,
        session.id
      );
      if (!unlocked) {
        return {
          errorResponse: NextResponse.json(
            {
              error: 'Counter terminal is locked. Enter your Security PIN to continue.',
              code: 'PIN_LOCKED',
            },
            { status: 423 }
          ),
        };
      }
    }
  }

  return { session };
}
