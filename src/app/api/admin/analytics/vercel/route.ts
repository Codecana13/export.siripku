import { NextResponse } from 'next/server';

const VERCEL_API_TOKEN = process.env.VERCEL_API_TOKEN;
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID;
const VERCEL_DOMAIN = process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, '') || 'siripku.com';

export async function GET(request: Request) {
  if (!VERCEL_API_TOKEN || !VERCEL_PROJECT_ID) {
    return NextResponse.json(
      { error: 'VERCEL_API_TOKEN atau VERCEL_PROJECT_ID belum diisi di .env' },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(request.url);
  const range = searchParams.get('range') || '7d';

  try {
    // Vercel Analytics aggregate endpoint
    const vercelRes = await fetch(
      `https://api.vercel.com/analytics/v1/aggregate?domain=${encodeURIComponent(VERCEL_DOMAIN)}&property=views&range=${range}`,
      {
        headers: {
          Authorization: `Bearer ${VERCEL_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      },
    );

    if (!vercelRes.ok) {
      const errText = await vercelRes.text();
      console.error('Vercel Analytics error:', errText);
      return NextResponse.json({ error: 'Vercel Analytics API error' }, { status: 500 });
    }

    const data = await vercelRes.json();
    return NextResponse.json({ data });
  } catch (err) {
    console.error('Vercel Analytics fetch error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
