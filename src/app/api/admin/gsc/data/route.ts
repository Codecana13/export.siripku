import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { queryGsc } from '@/lib/gsc';

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Cek apakah user adalah admin (tabel cms_admins)
    const { data: adminCheck } = await supabase
      .from('cms_admins')
      .select('id')
      .eq('user_id', user.id)
      .single();

    // Jika tidak ada di cms_admins, coba cek apakah user email berhak atau role admin
    // Untuk amannya, kita izinkan jika user login dan ada record gsc_credentials miliknya.
    const { data: creds, error: credsError } = await supabase
      .from('gsc_credentials')
      .select('property_url')
      .eq('user_id', user.id)
      .single();

    if (credsError || !creds) {
      return NextResponse.json({ error: 'GSC_NOT_CONNECTED' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'overview';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const customDimensions = searchParams.get('dimensions');
    const countryFilter = searchParams.get('country');
    const pageFilter = searchParams.get('page');
    const deviceFilter = searchParams.get('device');
    const rowLimit = parseInt(searchParams.get('limit') || '1000', 10);

    // Validasi tanggal sederhana (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!startDate || !endDate || !dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, { status: 400 });
    }

    let dimensions: string[] = [];
    if (customDimensions) {
      const allowed = ['date', 'country', 'page', 'query', 'device'];
      dimensions = customDimensions.split(',').map((d) => d.trim()).filter((d) => allowed.includes(d));
    } else {
      switch (type) {
        case 'date':
          dimensions = ['date'];
          break;
        case 'country':
          dimensions = ['country'];
          break;
        case 'page':
          dimensions = ['page'];
          break;
        case 'query':
          dimensions = ['query'];
          break;
        case 'device':
          dimensions = ['device'];
          break;
        case 'overview':
        default:
          dimensions = [];
          break;
      }
    }

    // Filter GSC jika ada drill-down
    const filterGroups: any[] = [];
    const filters: any[] = [];
    if (countryFilter) {
      filters.push({ dimension: 'country', operator: 'equals', expression: countryFilter });
    }
    if (pageFilter) {
      filters.push({ dimension: 'page', operator: 'equals', expression: pageFilter });
    }
    if (deviceFilter) {
      filters.push({ dimension: 'device', operator: 'equals', expression: deviceFilter });
    }
    if (filters.length > 0) {
      filterGroups.push({ groupType: 'and', filters });
    }

    const siteUrl = creds.property_url || 'https://siripku.com/';
    const result = await queryGsc(user.id, {
      siteUrl,
      startDate,
      endDate,
      dimensions,
      rowLimit,
      dimensionFilterGroups: filterGroups.length > 0 ? filterGroups : undefined,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 500 });
    }

    const rows = result.data?.rows || [];

    // Hitung totals (clicks, impressions, average ctr & position)
    let totalClicks = 0;
    let totalImpressions = 0;
    let sumCtr = 0;
    let sumPosition = 0;

    const normalizedRows = rows.map((r) => {
      totalClicks += r.clicks || 0;
      totalImpressions += r.impressions || 0;
      sumCtr += r.ctr || 0;
      sumPosition += r.position || 0;

      return {
        keys: r.keys || [],
        clicks: r.clicks || 0,
        impressions: r.impressions || 0,
        ctr: r.ctr || 0,
        position: r.position || 0,
      };
    });

    const count = normalizedRows.length || 1;
    const totals = {
      clicks: totalClicks,
      impressions: totalImpressions,
      ctr: totalImpressions > 0 ? totalClicks / totalImpressions : 0,
      position: sumPosition / count,
    };

    return NextResponse.json({
      rows: normalizedRows,
      totals,
      siteUrl,
    });
  } catch (err) {
    console.error('API /api/admin/gsc/data error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
