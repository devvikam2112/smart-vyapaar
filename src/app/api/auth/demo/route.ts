import { NextResponse } from 'next/server';
import {
  buildCookieOptions,
  createDemoSession,
  getServerSession,
  SESSION_COOKIE_NAME,
  signSessionPayload,
  toPublicSessionUser,
} from '@/lib/auth/session';
import { getMerchantWorkspace, resetDemoWorkspace } from '@/lib/db/repository';

export async function POST(request: Request) {
  let reset = false;
  try {
    const body = (await request.json().catch(() => ({}))) as { reset?: boolean };
    reset = Boolean(body?.reset);
  } catch {
    reset = false;
  }

  const existing = await getServerSession();
  const demoSession =
    existing?.mode === 'demo' ? existing : createDemoSession();

  if (reset) {
    await resetDemoWorkspace(demoSession.id);
  } else {
    await getMerchantWorkspace('demo', demoSession.id);
  }

  const signed = signSessionPayload(demoSession);
  const res = NextResponse.json({
    ok: true,
    user: toPublicSessionUser(demoSession),
  });
  res.cookies.set(SESSION_COOKIE_NAME, signed, buildCookieOptions());
  return res;
}
