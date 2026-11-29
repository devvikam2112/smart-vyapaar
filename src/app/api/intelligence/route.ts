import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { getMerchantWorkspace, recordActivity } from '@/lib/db/repository';
import { runDeterministicTriage } from '@/lib/triage/engine';
import { enhanceTriageWithGemini } from '@/lib/ai/gemini';

async function handleTriage(request: Request, useAi: boolean) {
  const guard = await requireApiSession(request, 30);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const deterministic = runDeterministicTriage(workspace.items);
  const report = useAi
    ? await enhanceTriageWithGemini(workspace.items, deterministic, workspace.profile)
    : deterministic;

  if (useAi) {
    await recordActivity(
      session.mode,
      session.id,
      'triage_run',
      `Ran stock triage: ${report.urgentClearance.length} clearance, ${report.restockAlerts.length} restock, ${report.smartBundling.length} bundle combos.`
    );
  }

  return NextResponse.json({ report });
}

export async function GET(request: Request) {
  return handleTriage(request, false);
}

export async function POST(request: Request) {
  return handleTriage(request, true);
}
