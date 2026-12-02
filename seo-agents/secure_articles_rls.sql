-- Run once in Supabase SQL Editor before deploying the matching app code.
-- This project has no public.profiles table. CMS authorization uses this allowlist instead.

CREATE TABLE IF NOT EXISTS public.cms_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cms_admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_cms_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.cms_admins AS a
    WHERE a.user_id = (select auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_cms_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_cms_user() TO authenticated;

REVOKE ALL ON TABLE public.cms_admins FROM anon, authenticated;

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated users full access" ON public.articles;
DROP POLICY IF EXISTS "Allow public read access" ON public.articles;
DROP POLICY IF EXISTS "Allow public insert access" ON public.articles;
DROP POLICY IF EXISTS "Allow public update access" ON public.articles;
DROP POLICY IF EXISTS "Allow public delete access" ON public.articles;
DROP POLICY IF EXISTS "Public can read published articles" ON public.articles;
DROP POLICY IF EXISTS "CMS users manage articles" ON public.articles;

CREATE POLICY "Public can read published articles"
ON public.articles
FOR SELECT
TO anon, authenticated
USING (status = 'published');

CREATE POLICY "CMS users manage articles"
ON public.articles
FOR ALL
TO authenticated
USING ((select public.is_cms_user()))
WITH CHECK ((select public.is_cms_user()));
