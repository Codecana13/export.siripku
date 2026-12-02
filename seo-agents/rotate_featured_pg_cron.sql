-- Rotate the featured ('main') published article once every 24 hours in Supabase cloud.
-- Paste and run once in Supabase SQL Editor.

create extension if not exists pg_cron with schema extensions;

create or replace function public.rotate_featured_siripku_article()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_featured_id uuid;
  next_featured_id uuid;
begin
  select id into current_featured_id
  from public.articles
  where status = 'published' and is_featured = true
  order by updated_at desc, created_at asc
  limit 1;

  if current_featured_id is null then
    select id into next_featured_id
    from public.articles
    where status = 'published'
    order by created_at asc, id asc
    limit 1;
  else
    with ordered as (
      select
        id,
        row_number() over (order by created_at asc, id asc) as rn
      from public.articles
      where status = 'published'
    ),
    cur as (
      select rn from ordered where id = current_featured_id
    )
    select o.id into next_featured_id
    from ordered o, cur
    where o.rn > cur.rn
    order by o.rn asc
    limit 1;

    if next_featured_id is null then
      select id into next_featured_id
      from public.articles
      where status = 'published'
      order by created_at asc, id asc
      limit 1;
    end if;
  end if;

  if next_featured_id is null then
    return null;
  end if;

  update public.articles
  set is_featured = (id = next_featured_id),
      updated_at = case when id = next_featured_id or is_featured = true then timezone('utc', now()) else updated_at end
  where is_featured = true or id = next_featured_id;

  return next_featured_id;
end;
$$;

-- Remove existing daily rotation schedule if re-running this script
do $$
begin
  perform cron.unschedule('siripku-rotate-featured-daily');
exception when others then
  null;
end $$;

-- Run once every 24 hours at 00:00 UTC (07:00 WIB)
select cron.schedule(
  'siripku-rotate-featured-daily',
  '0 0 * * *',
  $$select public.rotate_featured_siripku_article();$$
);
