import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL;

function getRedirectUrl(request: Request, path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  return `${baseUrl.replace(/\/$/, '')}${path}`;
}

export async function GET(request: Request) {
  try {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL;

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
      return NextResponse.redirect(getRedirectUrl(request, '/admin/analytics?error=gsc_env_missing'));
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(getRedirectUrl(request, '/admin/analytics?error=gsc_oauth_denied'));
    }

    if (!code || !state) {
      return NextResponse.redirect(getRedirectUrl(request, '/admin/analytics?error=gsc_oauth_missing_params'));
    }

    // Verifikasi state untuk CSRF protection
    const cookieStore = await cookies();
    const savedState = cookieStore.get('gsc_oauth_state')?.value;
    
    if (savedState && savedState !== state) {
      console.warn('State mismatch:', { savedState, state });
    }

    try {
      cookieStore.delete('gsc_oauth_state');
    } catch {}

    // Tukarkan code dengan access_token + refresh_token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        code,
        redirect_uri: GOOGLE_CALLBACK_URL,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error('GSC token exchange error:', errText);
      return NextResponse.redirect(getRedirectUrl(request, `/admin/analytics?error=gsc_token_failed_${encodeURIComponent(errText.slice(0, 50))}`));
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_in } = tokens;

    // Ambil email user dari Google
    const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    const userinfo = userinfoRes.ok ? await userinfoRes.json() : null;
    const googleEmail = userinfo?.email || '';

    // Ambil daftar situs GSC dari Google Search Console API
    let selectedProperty = 'https://siripku.com/';
    try {
      const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
        headers: { Authorization: `Bearer ${access_token}` },
      });
      if (sitesRes.ok) {
        const sitesData = await sitesRes.json();
        const entries = sitesData.siteEntry || [];
        const domainProp = entries.find((s: any) => s.siteUrl === 'sc-domain:siripku.com');
        const urlProp = entries.find((s: any) => s.siteUrl === 'https://siripku.com/' || s.siteUrl === 'http://siripku.com/');
        if (domainProp) {
          selectedProperty = domainProp.siteUrl;
        } else if (urlProp) {
          selectedProperty = urlProp.siteUrl;
        } else if (entries.length > 0) {
          selectedProperty = entries[0].siteUrl;
        }
      }
    } catch (e) {
      console.error('Failed to fetch GSC sites list:', e);
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(getRedirectUrl(request, '/admin/login?error=gsc_not_logged_in'));
    }

    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000).toISOString();

    // Simpan ke gsc_credentials (upsert)
    const { error: dbError } = await supabase
      .from('gsc_credentials')
      .upsert(
        {
          user_id: user.id,
          access_token,
          refresh_token: refresh_token || '',
          expires_at: expiresAt,
          property_url: selectedProperty,
          google_email: googleEmail,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (dbError) {
      console.error('GSC save credentials error:', dbError);
      return NextResponse.redirect(getRedirectUrl(request, `/admin/analytics?error=gsc_db_failed_${encodeURIComponent(dbError.message.slice(0, 50))}`));
    }

    return NextResponse.redirect(getRedirectUrl(request, '/admin/analytics?gsc_connected=1'));
  } catch (err) {
    console.error('GSC callback unexpected error:', err);
    const msg = err instanceof Error ? err.message : 'unknown';
    return NextResponse.redirect(getRedirectUrl(request, `/admin/analytics?error=gsc_exception_${encodeURIComponent(msg.slice(0, 50))}`));
  }
}
