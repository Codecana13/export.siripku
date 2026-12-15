import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { queryGa4Report } from '@/lib/ga4';

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'pages'; // pages | countries | overview
    const startDate = searchParams.get('startDate') || '30daysAgo';
    const endDate = searchParams.get('endDate') || 'today';

    let dimensions = ['pagePath'];
    if (type === 'countries') {
      dimensions = ['country'];
    } else if (type === 'overview') {
      dimensions = [];
    }

    const report = await queryGa4Report(user.id, {
      propertyId: process.env.GA_PROPERTY_ID || '',
      startDate,
      endDate,
      dimensions,
      metrics: ['screenPageViews', 'activeUsers'],
      limit: 25,
    });

    return NextResponse.json({ success: true, report });
  } catch (err: any) {
    console.error('GA4 Data API Error:', err.message || err);
    return NextResponse.json({
      success: false,
      error: err.message || 'GA4_API_ERROR',
      message: 'Silakan klik tombol "Hubungkan Ulang / GA4 Permission" di atas untuk memberikan izin akses Google Analytics.'
    }, { status: 200 });
  }
}
