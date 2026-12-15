-- Tabel untuk menyimpan OAuth credentials Google Search Console per user CMS
-- Jalankan di Supabase SQL Editor sebelum route /api/admin/gsc/* digunakan.

CREATE TABLE IF NOT EXISTS public.gsc_credentials (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  property_url text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.gsc_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own GSC credentials"
ON public.gsc_credentials
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
