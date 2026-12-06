begin;

alter table public.articles
  add column if not exists published_at timestamptz,
  add column if not exists author_slug text not null default 'siripku-editorial-team';

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'articles'
      and column_name = 'created_at' and data_type = 'timestamp without time zone'
  ) then
    alter table public.articles
      alter column created_at type timestamptz using created_at at time zone 'UTC';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'articles'
      and column_name = 'updated_at' and data_type = 'timestamp without time zone'
  ) then
    alter table public.articles
      alter column updated_at type timestamptz using updated_at at time zone 'UTC';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'articles'
      and column_name = 'scheduled_date' and data_type = 'timestamp without time zone'
  ) then
    alter table public.articles
      alter column scheduled_date type timestamptz using scheduled_date at time zone 'UTC';
  end if;
end $$;

alter table public.articles
  alter column created_at set default now(),
  alter column updated_at set default now();

create table if not exists public.article_publishing_settings (
  id boolean primary key default true check (id),
  batch_size integer not null default 3 check (batch_size > 0),
  interval_between_batches interval not null default interval '4 hours' check (interval_between_batches > interval '0'),
  next_publish_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.article_publishing_settings (id, batch_size, interval_between_batches, next_publish_at)
values (true, 3, interval '4 hours', '2026-12-07T00:00:00Z')
on conflict (id) do update
set batch_size = excluded.batch_size,
    interval_between_batches = excluded.interval_between_batches,
    next_publish_at = excluded.next_publish_at,
    updated_at = now();

create or replace function public.maintain_article_timestamps()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
    new.updated_at := coalesce(new.updated_at, now());
    if new.status = 'published' then
      new.published_at := coalesce(new.published_at, now());
    end if;
    return new;
  end if;

  new.created_at := old.created_at;
  new.published_at := old.published_at;

  if old.status is distinct from 'published' and new.status = 'published' then
    new.published_at := coalesce(new.published_at, now());
  end if;

  if row(new.title, new.content_html, new.content_text)
     is distinct from row(old.title, old.content_html, old.content_text) then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;

  return new;
end;
$$;

drop trigger if exists articles_maintain_timestamps on public.articles;
create trigger articles_maintain_timestamps
before insert or update on public.articles
for each row execute function public.maintain_article_timestamps();

create index if not exists idx_articles_published_at
  on public.articles (published_at desc)
  where status = 'published';

create index if not exists idx_articles_scheduled_date
  on public.articles (scheduled_date asc)
  where status = 'scheduled';

create or replace function public.plan_siripku_draft_schedule(
  starts_at timestamptz,
  articles_per_batch integer,
  every interval
)
returns table (article_id uuid, slot integer, scheduled_at timestamptz)
language sql
stable
as $$
  select
    id,
    ((row_number() over (order by created_at asc, id asc) - 1) / articles_per_batch)::integer + 1,
    starts_at + (((row_number() over (order by created_at asc, id asc) - 1) / articles_per_batch)::integer * every)
  from public.articles
  where status = 'draft';
$$;

create or replace function public.schedule_siripku_drafts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  settings public.article_publishing_settings%rowtype;
  max_scheduled timestamptz;
  last_slot_count integer := 0;
  open_in_last_slot integer := 0;
  next_slot_start timestamptz;
  scheduled_count integer;
begin
  select * into settings from public.article_publishing_settings where id = true;

  select max(scheduled_date) into max_scheduled
  from public.articles
  where status = 'scheduled';

  if max_scheduled is not null and max_scheduled >= now() then
    select count(*) into last_slot_count
    from public.articles
    where status = 'scheduled'
      and scheduled_date = max_scheduled;

    open_in_last_slot := greatest(settings.batch_size - last_slot_count, 0);
    next_slot_start := max_scheduled + settings.interval_between_batches;
  else
    open_in_last_slot := 0;
    next_slot_start := greatest(coalesce(settings.next_publish_at, now()), now());
  end if;

  with drafts as (
    select
      id,
      row_number() over (order by created_at asc, id asc) as rn
    from public.articles
    where status = 'draft'
  ),
  plan as (
    select
      id as article_id,
      case
        when rn <= open_in_last_slot then max_scheduled
        else next_slot_start + (((rn - open_in_last_slot - 1) / settings.batch_size)::integer * settings.interval_between_batches)
      end as scheduled_at
    from drafts
  )
  update public.articles article
  set status = 'scheduled', scheduled_date = plan.scheduled_at
  from plan
  where article.id = plan.article_id;

  get diagnostics scheduled_count = row_count;
  return scheduled_count;
end;
$$;

create or replace function public.publish_due_siripku_articles()
returns table (id uuid, slug text, published_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.articles article
  set status = 'published'
  where article.status = 'scheduled'
    and article.scheduled_date <= now()
  returning article.id, article.slug::text, article.published_at;
end;
$$;

create extension if not exists pg_cron with schema extensions;

do $$
begin
  perform cron.unschedule('siripku-publish-drafts');
exception when others then
  null;
end $$;

do $$
begin
  perform cron.unschedule('siripku-publish-due-articles');
exception when others then
  null;
end $$;

select cron.schedule(
  'siripku-publish-due-articles',
  '*/5 * * * *',
  $$select public.schedule_siripku_drafts(); select public.publish_due_siripku_articles();$$
);

commit;
