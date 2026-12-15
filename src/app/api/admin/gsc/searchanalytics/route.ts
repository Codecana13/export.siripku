import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

async function getValidAccessToken(supabase: any, userId: string): Promise<string | null> {
  const { data: creds, error } = await supabase
    .from('gsc_credentials')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', userId)
    .single();

  if (error || !creds) return null;

  // Kalau token masih berlaku (> 5 menit lagi), pakai langsung
  if (creds.expires_at && new Date(creds.expires_at) > new Date(Date.now() + 5 * 60 * 1000)) {
    return creds.access_token;
  }

  // Kalau expired dan ada refresh_token, refresh
  if (creds.refresh_token) {
    try {
      const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID ?? '',
          client_secret: GOOGLE_CLIENT_SECRET ?? '',
          refresh_token: creds.refresh_token,
          grant_type: 'refresh_token',
        }),
      });

      if (refreshRes.ok) {
        const tokens = await refreshRes.json();
        const newAccessToken = tokens.access_token;
        const newExpiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString();

        await supabase
          .from('gsc_credentials')
          .update({ access_token: newAccessToken, expires_at: newExpiresAt })
          .eq('user_id', userId);

        return newAccessToken;
      }
    } catch {
      // gagal refresh, return null
    }
  }

  return null;
}

export async function GET(request: Request) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return NextResponse.json(
      { error: 'GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET belum diisi di .env' },
      { status: 500 },
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const accessToken = await getValidAccessToken(supabase, user.id);
  if (!accessToken) {
    return NextResponse.json(
      { error: 'GSC belum terhubung. Silakan connect terlebih dahulu.' },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const siteUrl = searchParams.get('siteUrl') || process.env.NEXT_PUBLIC_SITE_URL || 'https://siripku.com/';
  const startDate = searchParams.get('startDate') || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const endDate = searchParams.get('endDate') || new Date().toISOString().split('T')[0];
  const dimensions = (searchParams.get('dimensions') || 'query').split(',');
  const rowLimit = Number.parseInt(searchParams.get('rowLimit') || '20', 10);

  try {
    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const gscRes = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate,
          endDate,
          dimensions,
          rowLimit,
          orderBy: [{ field: 'clicks', sortOrder: 'DESCENDING' }],
        }),
      },
    );

    if (!gscRes.ok) {
      if (gscRes.status === 401 || gscRes.status === 403) {
        return NextResponse.json(
          { error: 'GSC token expired atau tidak memiliki akses ke properti ini. Re-connect GSC.' },
          { status: 401 },
        );
      }
      const errText = await gscRes.text();
      console.error('GSC API error:', errText);
      return NextResponse.json({ error: 'GSC API error' }, { status: 500 });
    }

    const data = await gscRes.json();
    return NextResponse.json({ data });
  } catch (err) {
    console.error('GSC searchanalytics error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
