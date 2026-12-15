import { createServerSupabaseClient } from '@/lib/supabase/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

export interface GscQueryOptions {
  siteUrl: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  dimensions?: string[]; // e.g. ['date'], ['country'], ['page'], ['query'], ['device']
  rowLimit?: number;
  startRow?: number;
  dimensionFilterGroups?: Array<{
    groupType?: string;
    filters: Array<{
      dimension: string;
      operator: string;
      expression: string;
    }>;
  }>;
}

export interface GscRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscApiResponse {
  rows?: GscRow[];
  responseAggregationType?: string;
}

/**
 * Mendapatkan access token yang valid untuk user tertentu.
 * Jika sudah expired atau akan expired dalam < 60 detik, lakukan refresh token otomatis.
 */
export async function getValidAccessToken(userId: string): Promise<{ accessToken?: string; error?: 'GSC_RECONNECT_REQUIRED' | 'GSC_NOT_CONNECTED' }> {
  const supabase = await createServerSupabaseClient();
  const { data: creds, error } = await supabase
    .from('gsc_credentials')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', userId)
    .single();

  if (error || !creds || !creds.access_token) {
    return { error: 'GSC_NOT_CONNECTED' };
  }

  const expiresAtTime = creds.expires_at ? new Date(creds.expires_at).getTime() : 0;
  const now = Date.now();

  // Jika token masih berlaku (> 60 detik ke depan)
  if (expiresAtTime > now + 60 * 1000) {
    return { accessToken: creds.access_token };
  }

  // Jika expired atau hampir expired, lakukan refresh
  if (!creds.refresh_token || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return { error: 'GSC_RECONNECT_REQUIRED' };
  }

  try {
    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        refresh_token: creds.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    if (!refreshRes.ok) {
      console.error('GSC token refresh failed:', await refreshRes.text());
      return { error: 'GSC_RECONNECT_REQUIRED' };
    }

    const tokens = await refreshRes.json();
    const newAccessToken = tokens.access_token;
    const newExpiresIn = tokens.expires_in || 3600;
    const newExpiresAt = new Date(Date.now() + newExpiresIn * 1000).toISOString();

    await supabase
      .from('gsc_credentials')
      .update({
        access_token: newAccessToken,
        expires_at: newExpiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    return { accessToken: newAccessToken };
  } catch (err) {
    console.error('GSC token refresh exception:', err);
    return { error: 'GSC_RECONNECT_REQUIRED' };
  }
}

/**
 * Query data GSC Search Analytics API secara aman di server-side.
 */
export async function queryGsc(userId: string, options: GscQueryOptions): Promise<{ data?: GscApiResponse; error?: string; status?: number }> {
  const { accessToken, error: tokenError } = await getValidAccessToken(userId);
  if (tokenError || !accessToken) {
    return { error: tokenError || 'GSC_NOT_CONNECTED', status: 401 };
  }

  const {
    siteUrl,
    startDate,
    endDate,
    dimensions = [],
    rowLimit = 1000,
    startRow = 0,
    dimensionFilterGroups,
  } = options;

  const encodedSiteUrl = encodeURIComponent(siteUrl);
  const payload: any = {
    startDate,
    endDate,
    rowLimit,
    startRow,
    orderBy: [{ field: 'clicks', sortOrder: 'DESCENDING' }],
  };

  if (dimensions.length > 0) {
    payload.dimensions = dimensions;
  }

  if (dimensionFilterGroups && dimensionFilterGroups.length > 0) {
    payload.dimensionFilterGroups = dimensionFilterGroups;
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error(`GSC API error (${res.status}):`, errText);
      if (res.status === 401 || res.status === 403) {
        return { error: 'GSC_RECONNECT_REQUIRED', status: 401 };
      }
      if (res.status === 429) {
        return { error: 'GSC_RATE_LIMIT_EXCEEDED', status: 429 };
      }
      return { error: `GSC_API_ERROR: ${res.status}`, status: res.status };
    }

    const data: GscApiResponse = await res.json();
    return { data };
  } catch (err) {
    console.error('GSC query exception:', err);
    return { error: 'GSC_FETCH_ERROR', status: 500 };
  }
}
