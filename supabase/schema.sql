-- Nimbus-Vault Supabase Database & Storage Schema
-- Run this script in the Supabase SQL Editor before deploying or using sharing/metadata features.

-- 1. Private Storage Bucket & Row-Level Policies
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do update set public = false;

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
