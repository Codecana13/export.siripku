import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { ga_property_id } = await request.json();
    if (!ga_property_id) {
      return NextResponse.json({ error: 'GA4 Property ID wajib diisi' }, { status: 400 });
    }

    const { error: upsertError } = await supabase
      .from('gsc_credentials')
      .update({ ga_property_id })
      .eq('user_id', user.id);

    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
