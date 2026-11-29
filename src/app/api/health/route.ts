import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'SmartVyapaar',
    tagline: 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!',
    timestamp: new Date().toISOString(),
  });
}
