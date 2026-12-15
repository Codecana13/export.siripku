import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL;

const SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

export async function GET(request: Request) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CALLBACK_URL) {
    return NextResponse.json(
      { error: 'GOOGLE_CLIENT_ID atau GOOGLE_CALLBACK_URL belum diisi di .env' },
      { status: 500 },
    );
  }

  const state = crypto.randomUUID();

  // Simpan state di cookie untuk verifikasi saat callback (CSRF protection)
  const cookieStore = await cookies();
  cookieStore.set('gsc_oauth_state', state, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600, // 10 menit
    path: '/',
  });

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', GOOGLE_CALLBACK_URL);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', SCOPES);
  authUrl.searchParams.set('access_type', 'offline'); // agar dapat refresh_token
  authUrl.searchParams.set('prompt', 'consent'); // paksa tampilkan konsentimen agar refresh_token selalu dikirim
  authUrl.searchParams.set('state', state);

  return NextResponse.redirect(authUrl.toString());
}
