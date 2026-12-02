-- Speed up /blog pagination and trigram ILIKE search when articles scale to thousands.
-- Paste and run once in Supabase SQL Editor.

create extension if not exists pg_trgm with schema extensions;

create index if not exists idx_articles_published_created_at
  on public.articles (status, created_at desc)
  where status = 'published';

create index if not exists idx_articles_published_featured
  on public.articles (is_featured, created_at desc)
  where status = 'published';

create index if not exists idx_articles_title_trgm
  on public.articles using gin (title extensions.gin_trgm_ops);

create index if not exists idx_articles_category_trgm
  on public.articles using gin (category extensions.gin_trgm_ops);

create index if not exists idx_articles_meta_desc_trgm
  on public.articles using gin (meta_description extensions.gin_trgm_ops);
