import { getValidAccessToken } from '@/lib/gsc';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface Ga4ReportOptions {
  propertyId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  dimensions?: string[]; // e.g. ['pagePath', 'country']
  metrics?: string[];    // e.g. ['screenPageViews', 'activeUsers']
  limit?: number;
}

/**
 * Mengambil laporan GA4 menggunakan token OAuth user yang sama dengan GSC.
 */
export async function queryGa4Report(userId: string, options: Ga4ReportOptions) {
  const { accessToken, error } = await getValidAccessToken(userId);
  if (error || !accessToken) {
    throw new Error(error || 'GA4_AUTH_REQUIRED');
  }

  let propertyId = options.propertyId || process.env.GA_PROPERTY_ID;
  if (!propertyId) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from('gsc_credentials')
      .select('ga_property_id')
      .eq('user_id', userId)
      .single();
    if (data?.ga_property_id) {
      propertyId = data.ga_property_id;
    }
  }

  if (!propertyId) {
    throw new Error('GA_PROPERTY_ID belum dikonfigurasi. Harap isi GA4 Property ID di pengaturan.');
  }

  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;

  const body = {
    dateRanges: [{ startDate: options.startDate, endDate: options.endDate }],
    dimensions: (options.dimensions || ['pagePath']).map(name => ({ name })),
    metrics: (options.metrics || ['screenPageViews', 'activeUsers']).map(name => ({ name })),
    limit: options.limit || 20,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('GA4 API Error:', errText);
    throw new Error(`GA4 API error: ${res.status} - ${errText}`);
  }

  return await res.json();
}
