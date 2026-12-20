-- Nimbus-Vault Supabase Database & Storage Schema
-- Run this script in the Supabase SQL Editor before deploying or using sharing/metadata features.

-- 1. Private Storage Bucket (10 GB max object limit; per-tier caps enforced by PLAN_RULES & reserve_storage_quota) & Row-Level Policies
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 10737418240)
on conflict (id) do update set public = false, file_size_limit = 10737418240;

drop policy if exists "Users can view their own storage files" on storage.objects;
create policy "Users can view their own storage files"
on storage.objects for select
to authenticated
using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can upload their own storage files" on storage.objects;
create policy "Users can upload their own storage files"
on storage.objects for insert
to authenticated
with check (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can update their own storage files" on storage.objects;
create policy "Users can update their own storage files"
on storage.objects for update
to authenticated
using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can delete their own storage files" on storage.objects;
create policy "Users can delete their own storage files"
on storage.objects for delete
to authenticated
using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = auth.uid()::text
);

-- 2. Share Links Table (Owner-only RLS; public token access goes through server admin client)
create table if not exists public.file_shares (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    file_path text not null,
    token text not null unique,
    password_hash text,
    expires_at timestamptz,
    views integer not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists idx_file_shares_token on public.file_shares (token);
create index if not exists idx_file_shares_user_id on public.file_shares (user_id);

alter table public.file_shares enable row level security;

drop policy if exists "Owners can read own file shares" on public.file_shares;
create policy "Owners can read own file shares"
on public.file_shares for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Owners can create own file shares" on public.file_shares;
create policy "Owners can create own file shares"
on public.file_shares for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Owners can update own file shares" on public.file_shares;
create policy "Owners can update own file shares"
on public.file_shares for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Owners can delete own file shares" on public.file_shares;
create policy "Owners can delete own file shares"
on public.file_shares for delete
to authenticated
using (auth.uid() = user_id);

-- Atomic view counter callable only by server service_role
create or replace function public.increment_share_views(share_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    update public.file_shares
    set views = views + 1
    where id = share_id;
end;
$$;

revoke all on function public.increment_share_views(uuid) from public, anon, authenticated;
grant execute on function public.increment_share_views(uuid) to service_role;

-- 3. Vault File Metadata Table (Stars, Tags, Trash Restore Paths, Storage Quotas)
create table if not exists public.vault_items (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    path text not null,
    name text not null,
    original_path text,
    is_folder boolean not null default false,
    is_trashed boolean not null default false,
    trashed_at timestamptz,
    is_starred boolean not null default false,
    tag text,
    size_bytes bigint not null default 0 check (size_bytes >= 0),
    mime_type text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint vault_items_user_path_unique unique (user_id, path)
);

create index if not exists idx_vault_items_user_trashed on public.vault_items (user_id, is_trashed);

alter table public.vault_items enable row level security;

drop policy if exists "Owners can manage own vault items" on public.vault_items;
create policy "Owners can manage own vault items"
on public.vault_items for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_vault_items_updated_at on public.vault_items;
create trigger trg_vault_items_updated_at
before update on public.vault_items
for each row
execute function public.set_updated_at();

-- 4. Serverless Rate Limiting Table & Atomic Check RPC
create table if not exists public.rate_limits (
    key text primary key,
    hits integer not null default 1,
    window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
    rate_key text,
    max_hits integer,
    window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
    now_ts timestamptz := clock_timestamp();
    cur_hits integer;
    cur_start timestamptz;
    elapsed_seconds integer;
begin
    insert into public.rate_limits as rl (key, hits, window_start)
    values (rate_key, 1, now_ts)
    on conflict (key) do update
    set
        hits = case
            when extract(epoch from (now_ts - rl.window_start)) >= window_seconds then 1
            else rl.hits + 1
        end,
        window_start = case
            when extract(epoch from (now_ts - rl.window_start)) >= window_seconds then now_ts
            else rl.window_start
        end
    returning rl.hits, rl.window_start into cur_hits, cur_start;

    elapsed_seconds := greatest(0, floor(extract(epoch from (now_ts - cur_start)))::integer);

    return query select
        (cur_hits <= max_hits) as allowed,
        greatest(0, max_hits - cur_hits) as remaining,
        greatest(1, window_seconds - elapsed_seconds) as reset_after_seconds;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
