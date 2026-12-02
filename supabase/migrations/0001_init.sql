-- fulltrust: schema, row-level security, revision log, storage.
-- Run once in the Supabase SQL editor (or `supabase db push`).

-- ───────────────────────── admin ─────────────────────────
-- Exactly who may edit. No RLS policies => unreachable through the API;
-- rows are added from the SQL editor only.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ───────────────────────── content ─────────────────────────
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.tiles (
  id text primary key,
  type text not null check (type in ('hero', 'identity', 'about', 'projects', 'links', 'notes', 'files', 'status', 'contact', 'flower')),
  title text not null,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  layout jsonb not null,
  mobile_order int,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- List entries (projects, links, notes, files, socials) live in their own
-- table so RLS can hide private ones row by row.
create table public.items (
  id text primary key,
  tile_id text not null references public.tiles (id) on delete cascade,
  position double precision not null default 0,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index items_tile_position on public.items (tile_id, position);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch before update on public.site_settings for each row execute function public.touch_updated_at();
create trigger touch before update on public.tiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.items for each row execute function public.touch_updated_at();

-- ───────────────────────── RLS ─────────────────────────
alter table public.site_settings enable row level security;
alter table public.tiles enable row level security;
alter table public.items enable row level security;

create policy "settings readable" on public.site_settings
  for select using (true);
create policy "settings admin write" on public.site_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "tiles readable when public" on public.tiles
  for select using (visibility = 'public' or (select public.is_admin()));
create policy "tiles admin write" on public.tiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "items readable when public" on public.items
  for select using (
    (visibility = 'public' and exists (select 1 from public.tiles t where t.id = tile_id and t.visibility = 'public'))
    or (select public.is_admin())
  );
create policy "items admin write" on public.items
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.site_settings, public.tiles, public.items to anon, authenticated;
grant insert, update, delete on public.site_settings, public.tiles, public.items to authenticated;
revoke all on public.admins from anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ───────────────────────── revision log ─────────────────────────
create table public.revisions (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  table_name text not null,
  row_id text not null,
  op text not null,
  old_data jsonb,
  new_data jsonb
);
create index revisions_at on public.revisions (at desc);
alter table public.revisions enable row level security;
create policy "revisions admin read" on public.revisions
  for select to authenticated using ((select public.is_admin()));
grant select on public.revisions to authenticated;

create or replace function public.log_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.revisions (actor, table_name, row_id, op, new_data)
    values (auth.uid(), tg_table_name, new.id::text, tg_op, to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.revisions (actor, table_name, row_id, op, old_data, new_data)
    values (auth.uid(), tg_table_name, new.id::text, tg_op, to_jsonb(old), to_jsonb(new));
    return new;
  else
    insert into public.revisions (actor, table_name, row_id, op, old_data)
    values (auth.uid(), tg_table_name, old.id::text, tg_op, to_jsonb(old));
    return old;
  end if;
end;
$$;

create trigger log after insert or update or delete on public.site_settings for each row execute function public.log_revision();
create trigger log after insert or update or delete on public.tiles for each row execute function public.log_revision();
create trigger log after insert or update or delete on public.items for each row execute function public.log_revision();

-- ───────────────────────── storage ─────────────────────────
insert into storage.buckets (id, name, public)
values ('public-files', 'public-files', true), ('private-files', 'private-files', false)
on conflict (id) do nothing;

create policy "files admin manage" on storage.objects
  for all to authenticated
  using (bucket_id in ('public-files', 'private-files') and (select public.is_admin()))
  with check (bucket_id in ('public-files', 'private-files') and (select public.is_admin()));
