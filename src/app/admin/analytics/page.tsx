import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import AnalyticsDashboardClient from './AnalyticsDashboardClient';

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const range = (resolvedParams.range as string) || '28d';
  
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let gscCreds: { property_url?: string; google_email?: string; access_token?: string } | null = null;
  if (user) {
    const { data } = await supabase
      .from('gsc_credentials')
      .select('property_url, google_email, access_token')
      .eq('user_id', user.id)
      .single();
    gscCreds = data;
  }

  const isConnected = !!gscCreds?.access_token;
  const propertyUrl = gscCreds?.property_url || 'https://siripku.com/';
  const googleEmail = gscCreds?.google_email || '';

  return (
    <AnalyticsDashboardClient
      isConnected={isConnected}
      propertyUrl={propertyUrl}
      googleEmail={googleEmail}
      initialRange={range}
    />
  );
}
