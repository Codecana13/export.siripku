-- Auto-publish 4 oldest draft articles every 3 hours in Supabase cloud (runs 24/7 even when PC is off).
-- Paste and run once in Supabase SQL Editor.

create extension if not exists pg_cron with schema extensions;

create or replace function public.publish_siripku_draft_batch()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining_count int;
begin
  with batch as (
    select id
    from public.articles
    where status = 'draft'
    order by created_at asc
    limit 4
  )
  update public.articles a
  set status = 'published',
      updated_at = timezone('utc', now())
  from batch
  where a.id = batch.id;

  select count(*) into remaining_count
  from public.articles
  where status = 'draft';

  if remaining_count = 0 then
    perform cron.unschedule('siripku-publish-drafts');
  end if;
end;
$$;

-- Remove existing schedule if re-running this script
do $$
begin
  perform cron.unschedule('siripku-publish-drafts');
exception when others then
  null;
end $$;

-- Run every 3 hours (UTC: 00:00, 03:00, 06:00, 09:00, 12:00, 15:00, 18:00, 21:00)
select cron.schedule(
  'siripku-publish-drafts',
  '0 */3 * * *',
  $$select public.publish_siripku_draft_batch();$$
);
