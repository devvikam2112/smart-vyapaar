import { NextResponse } from 'next/server';
import {
  isFirestoreConfigured,
  isGeminiConfigured,
  isGoogleOAuthConfigured,
} from '@/lib/config/env';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'SmartVyapaar',
    tagline: 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!',
    timestamp: new Date().toISOString(),
    integrations: {
      googleOAuth: isGoogleOAuthConfigured(),
      geminiAi: isGeminiConfigured(),
      firestore: isFirestoreConfigured(),
    },
  });
}
