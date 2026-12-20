-- Membership-Based Storage & Atomic 3-Step Quota Enforcement Migration
-- Safe to run multiple times (idempotent).

-- 0. Ensure 'files' bucket supports Enterprise max single-file size (10 GB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 10737418240)
on conflict (id) do update set public = false, file_size_limit = 10737418240;

-- 1. User Membership & Quota Ledger
create table if not exists public.user_memberships (
    user_id uuid primary key references auth.users(id) on delete cascade,
    tier_id text not null default 'free' check (tier_id in ('free', 'pro', 'enterprise')),
    source text not null default 'default',
    status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
    storage_limit_bytes bigint not null default 1073741824,
    storage_used_bytes bigint not null default 0 check (storage_used_bytes >= 0),
    valid_until timestamptz null,
    updated_at timestamptz not null default now()
);

alter table public.user_memberships enable row level security;

drop policy if exists "Users can view own membership" on public.user_memberships;
create policy "Users can view own membership"
on public.user_memberships for select
to authenticated
using (auth.uid() = user_id);

-- 2. File Metadata & Upload State Machine
create table if not exists public.files (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    storage_path text not null unique,
    file_name text not null,
    mime_type text not null,
    size_bytes bigint not null check (size_bytes > 0),
    status text not null default 'pending' check (status in ('pending', 'active', 'deleted')),
    created_at timestamptz not null default now()
);

create index if not exists idx_files_user_status on public.files (user_id, status);
create index if not exists idx_files_pending_created on public.files (status, created_at);

alter table public.files enable row level security;

drop policy if exists "Users can view own files ledger" on public.files;
create policy "Users can view own files ledger"
on public.files for select
to authenticated
using (auth.uid() = user_id);

-- 3. Pre-Gateway Promo / Beta Upgrade Codes
create table if not exists public.promo_codes (
    code text primary key,
    tier_id text not null check (tier_id in ('pro', 'enterprise')),
    duration_days integer not null check (duration_days > 0),
    max_uses integer not null default 1,
    used_count integer not null default 0,
    expires_at timestamptz null
);

alter table public.promo_codes enable row level security;

-- 4. Webhook Idempotency Log (for future payment gateway hooks)
create table if not exists public.webhook_events (
    event_id text primary key,
    provider text not null,
    processed_at timestamptz not null default now()
);

alter table public.webhook_events enable row level security;

-- 5. Auto-Provision Free Membership on New User Signup + Backfill Existing Users
create or replace function public.handle_new_user_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.user_memberships (
        user_id,
        tier_id,
        source,
        status,
        storage_limit_bytes,
        storage_used_bytes
    )
    values (NEW.id, 'free', 'default', 'active', 1073741824, 0)
    on conflict (user_id) do nothing;
    return NEW;
end;
$$;

drop trigger if exists on_auth_user_created_membership on auth.users;
create trigger on_auth_user_created_membership
after insert on auth.users
for each row execute function public.handle_new_user_membership();

insert into public.user_memberships (user_id, tier_id, source, status, storage_limit_bytes, storage_used_bytes)
select id, 'free', 'default', 'active', 1073741824, 0
from auth.users
on conflict (user_id) do nothing;

-- 6. Lazy Expiry & Membership Fetch RPC
create or replace function public.get_or_refresh_membership(p_user_id uuid)
returns table (
    user_id uuid,
    tier_id text,
    source text,
    status text,
    storage_limit_bytes bigint,
    storage_used_bytes bigint,
    valid_until timestamptz,
    updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is not null and auth.uid() <> p_user_id then
        raise exception 'UNAUTHORIZED';
    end if;

    insert into public.user_memberships (user_id, tier_id, source, status, storage_limit_bytes, storage_used_bytes)
    values (p_user_id, 'free', 'default', 'active', 1073741824, 0)
    on conflict on constraint user_memberships_pkey do nothing;

    perform 1 from public.user_memberships um where um.user_id = p_user_id for update;

    update public.user_memberships um
    set
        tier_id = 'free',
        status = 'expired',
        storage_limit_bytes = 1073741824,
        updated_at = now()
    where um.user_id = p_user_id
      and um.valid_until is not null
      and um.valid_until < now()
      and um.tier_id <> 'free';

    return query
    select
        um.user_id,
        um.tier_id,
        um.source,
        um.status,
        um.storage_limit_bytes,
        um.storage_used_bytes,
        um.valid_until,
        um.updated_at
    from public.user_memberships um
    where um.user_id = p_user_id;
end;
$$;

revoke all on function public.get_or_refresh_membership(uuid) from public, anon;
grant execute on function public.get_or_refresh_membership(uuid) to authenticated, service_role;

-- 7. Atomic 3-Step Quota Reservation RPC (Reserve)
create or replace function public.reserve_storage_quota(
    p_user_id uuid,
    p_file_name text,
    p_mime_type text,
    p_size_bytes bigint,
    p_max_single_file_bytes bigint,
    p_folder_prefix text default ''
)
returns table (file_id uuid, storage_path text)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_tier text;
    v_valid_until timestamptz;
    v_new_file_id uuid := gen_random_uuid();
    v_safe_name text;
    v_clean_prefix text;
    v_path text;
begin
    if auth.uid() is not null and auth.uid() <> p_user_id then
        raise exception 'UNAUTHORIZED';
    end if;

    if p_size_bytes is null or p_size_bytes <= 0 then
        raise exception 'INVALID_FILE_SIZE';
    end if;

    -- 1. Enforce tier single-file cap
    if p_size_bytes > p_max_single_file_bytes then
        raise exception 'FILE_TOO_LARGE_FOR_TIER';
    end if;

    -- Ensure membership exists
    insert into public.user_memberships (user_id, tier_id, source, status, storage_limit_bytes, storage_used_bytes)
    values (p_user_id, 'free', 'default', 'active', 1073741824, 0)
    on conflict on constraint user_memberships_pkey do nothing;

    -- 2. Lock membership row & perform lazy expiry downgrade
    select um.tier_id, um.valid_until
    into v_tier, v_valid_until
    from public.user_memberships um
    where um.user_id = p_user_id
    for update;

    if not found then
        raise exception 'MEMBERSHIP_NOT_FOUND';
    end if;

    if v_valid_until is not null and v_valid_until < now() and v_tier <> 'free' then
        update public.user_memberships
        set
            tier_id = 'free',
            status = 'expired',
            storage_limit_bytes = 1073741824,
            updated_at = now()
        where user_id = p_user_id;

        -- Re-check against free single-file cap (50 MB) after downgrade
        if p_size_bytes > 52428800 then
            raise exception 'FILE_TOO_LARGE_FOR_TIER';
        end if;
    end if;

    -- 3. Atomically reserve quota if within limit
    update public.user_memberships
    set
        storage_used_bytes = storage_used_bytes + p_size_bytes,
        updated_at = now()
    where user_id = p_user_id
      and (storage_used_bytes + p_size_bytes) <= storage_limit_bytes;

    if not found then
        raise exception 'STORAGE_QUOTA_EXCEEDED';
    end if;

    -- 4. Create pending file record
    v_safe_name := regexp_replace(coalesce(p_file_name, 'file'), '[^a-zA-Z0-9._-]', '_', 'g');
    v_clean_prefix := trim(both '/' from regexp_replace(coalesce(p_folder_prefix, ''), '\.\.|\\', '', 'g'));
    if v_clean_prefix <> '' then
        v_path := p_user_id::text || '/' || v_clean_prefix || '/' || v_new_file_id::text || '-' || v_safe_name;
    else
        v_path := p_user_id::text || '/' || v_new_file_id::text || '-' || v_safe_name;
    end if;

    insert into public.files (id, user_id, storage_path, file_name, mime_type, size_bytes, status)
    values (
        v_new_file_id,
        p_user_id,
        v_path,
        p_file_name,
        coalesce(nullif(trim(p_mime_type), ''), 'application/octet-stream'),
        p_size_bytes,
        'pending'
    );

    return query select v_new_file_id, v_path;
end;
$$;

revoke all on function public.reserve_storage_quota(uuid, text, text, bigint, bigint, text) from public, anon;
grant execute on function public.reserve_storage_quota(uuid, text, text, bigint, bigint, text) to authenticated, service_role;

-- 8. Commit Upload & Verify Actual Object Size RPC (Commit)
create or replace function public.complete_file_upload(
    p_user_id uuid,
    p_file_id uuid,
    p_actual_size_bytes bigint
)
returns table (
    ok boolean,
    error_code text,
    storage_path text,
    file_name text,
    size_bytes bigint,
    mime_type text
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_file public.files%rowtype;
begin
    if auth.uid() is not null and auth.uid() <> p_user_id then
        raise exception 'UNAUTHORIZED';
    end if;

    select *
    into v_file
    from public.files f
    where f.id = p_file_id
      and f.user_id = p_user_id
    for update;

    if not found then
        return query select false, 'FILE_NOT_FOUND'::text, null::text, null::text, 0::bigint, null::text;
        return;
    end if;

    if v_file.status <> 'pending' then
        return query select (v_file.status = 'active'),
            case when v_file.status = 'active' then null::text else 'INVALID_FILE_STATUS'::text end,
            v_file.storage_path,
            v_file.file_name,
            v_file.size_bytes,
            v_file.mime_type;
        return;
    end if;

    -- Tampering / size mismatch check: refund reserved bytes and mark deleted
    if p_actual_size_bytes is null or p_actual_size_bytes <= 0 or p_actual_size_bytes > v_file.size_bytes then
        update public.files
        set status = 'deleted'
        where id = p_file_id;

        update public.user_memberships
        set
            storage_used_bytes = greatest(0, storage_used_bytes - v_file.size_bytes),
            updated_at = now()
        where user_id = p_user_id;

        return query select false, 'SIZE_MISMATCH'::text, v_file.storage_path, v_file.file_name, v_file.size_bytes, v_file.mime_type;
        return;
    end if;

    -- Refund excess reserved bytes if actual object is smaller than claimed
    if p_actual_size_bytes < v_file.size_bytes then
        update public.user_memberships
        set
            storage_used_bytes = greatest(0, storage_used_bytes - (v_file.size_bytes - p_actual_size_bytes)),
            updated_at = now()
        where user_id = p_user_id;
    end if;

    update public.files
    set
        status = 'active',
        size_bytes = p_actual_size_bytes
    where id = p_file_id;

    return query select true, null::text, v_file.storage_path, v_file.file_name, p_actual_size_bytes, v_file.mime_type;
end;
$$;

revoke all on function public.complete_file_upload(uuid, uuid, bigint) from public, anon;
grant execute on function public.complete_file_upload(uuid, uuid, bigint) to authenticated, service_role;

-- 9. Atomic File Deletion & Quota Refund RPC
create or replace function public.delete_user_file(
    p_user_id uuid,
    p_file_id uuid
)
returns table (
    deleted boolean,
    storage_path text,
    released_bytes bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_file public.files%rowtype;
begin
    if auth.uid() is not null and auth.uid() <> p_user_id then
        raise exception 'UNAUTHORIZED';
    end if;

    select *
    into v_file
    from public.files f
    where f.id = p_file_id
      and f.user_id = p_user_id
    for update;

    if not found or v_file.status = 'deleted' then
        return query select false, null::text, 0::bigint;
        return;
    end if;

    update public.files
    set status = 'deleted'
    where id = p_file_id;

    update public.user_memberships
    set
        storage_used_bytes = greatest(0, storage_used_bytes - v_file.size_bytes),
        updated_at = now()
    where user_id = p_user_id;

    return query select true, v_file.storage_path, v_file.size_bytes;
end;
$$;

revoke all on function public.delete_user_file(uuid, uuid) from public, anon;
grant execute on function public.delete_user_file(uuid, uuid) to authenticated, service_role;

-- 10. Atomic Promo Code Redemption RPC
create or replace function public.redeem_promo_code(
    p_user_id uuid,
    p_code text
)
returns table (
    ok boolean,
    error_code text,
    tier_id text,
    storage_limit_bytes bigint,
    valid_until timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_promo public.promo_codes%rowtype;
    v_limit bigint;
    v_new_valid_until timestamptz;
begin
    if auth.uid() is not null and auth.uid() <> p_user_id then
        raise exception 'UNAUTHORIZED';
    end if;

    select *
    into v_promo
    from public.promo_codes pc
    where upper(pc.code) = upper(trim(coalesce(p_code, '')))
    for update;

    if not found then
        return query select false, 'INVALID_CODE'::text, null::text, 0::bigint, null::timestamptz;
        return;
    end if;

    if v_promo.expires_at is not null and v_promo.expires_at < now() then
        return query select false, 'PROMO_EXPIRED'::text, null::text, 0::bigint, null::timestamptz;
        return;
    end if;

    if v_promo.used_count >= v_promo.max_uses then
        return query select false, 'PROMO_EXHAUSTED'::text, null::text, 0::bigint, null::timestamptz;
        return;
    end if;

    v_limit := case v_promo.tier_id
        when 'pro' then 53687091200::bigint
        when 'enterprise' then 536870912000::bigint
        else 1073741824::bigint
    end;

    insert into public.user_memberships (user_id, tier_id, source, status, storage_limit_bytes, storage_used_bytes)
    values (p_user_id, 'free', 'default', 'active', 1073741824, 0)
    on conflict on constraint user_memberships_pkey do nothing;

    perform 1 from public.user_memberships um where um.user_id = p_user_id for update;

    update public.promo_codes
    set used_count = used_count + 1
    where code = v_promo.code;

    update public.user_memberships um
    set
        tier_id = v_promo.tier_id,
        source = 'promo_code',
        status = 'active',
        storage_limit_bytes = v_limit,
        valid_until = greatest(coalesce(um.valid_until, now()), now()) + make_interval(days => v_promo.duration_days),
        updated_at = now()
    where um.user_id = p_user_id
    returning um.valid_until into v_new_valid_until;

    return query select true, null::text, v_promo.tier_id, v_limit, v_new_valid_until;
end;
$$;

revoke all on function public.redeem_promo_code(uuid, text) from public, anon;
grant execute on function public.redeem_promo_code(uuid, text) to authenticated, service_role;

-- 11. Stale Pending Upload Reaper RPC (Background Cron, service_role only)
create or replace function public.reap_stale_pending_uploads()
returns table (
    file_id uuid,
    storage_path text,
    refunded_bytes bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_row record;
begin
    for v_row in
        select f.id, f.user_id, f.storage_path, f.size_bytes
        from public.files f
        where f.status = 'pending'
          and f.created_at < now() - interval '2 hours'
        for update skip locked
    loop
        update public.files
        set status = 'deleted'
        where id = v_row.id;

        update public.user_memberships
        set
            storage_used_bytes = greatest(0, storage_used_bytes - v_row.size_bytes),
            updated_at = now()
        where user_id = v_row.user_id;

        file_id := v_row.id;
        storage_path := v_row.storage_path;
        refunded_bytes := v_row.size_bytes;
        return next;
    end loop;
end;
$$;

revoke all on function public.reap_stale_pending_uploads() from public, anon, authenticated;
grant execute on function public.reap_stale_pending_uploads() to service_role;
