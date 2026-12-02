-- The recovery screen intentionally distinguishes missing accounts before login.
-- Keep privileged reads in a schema that PostgREST does not expose.
create schema if not exists gymbros_auth_private;
revoke all on schema gymbros_auth_private from public, anon, authenticated;
grant usage on schema gymbros_auth_private to anon, authenticated;

create table gymbros_auth_private.recovery_lookup_limit (
  singleton boolean primary key default true check (singleton),
  minute_bucket bigint not null,
  attempts integer not null
);
revoke all on gymbros_auth_private.recovery_lookup_limit from public, anon, authenticated;
alter table gymbros_auth_private.recovery_lookup_limit enable row level security;

create function gymbros_auth_private.recovery_account_exists(p_email text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(btrim(p_email));
  current_minute bigint := floor(extract(epoch from clock_timestamp()) / 60)::bigint;
begin
  if normalized_email is null or length(normalized_email) > 254
     or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Invalid recovery email' using errcode = '22023';
  end if;

  insert into gymbros_auth_private.recovery_lookup_limit as quota (singleton, minute_bucket, attempts)
  values (true, current_minute, 1)
  on conflict (singleton) do update
  set minute_bucket = greatest(quota.minute_bucket, excluded.minute_bucket),
      attempts = case when quota.minute_bucket < excluded.minute_bucket then 1 else quota.attempts + 1 end
  where quota.minute_bucket < excluded.minute_bucket or quota.attempts < 60;

  if not found then
    raise sqlstate 'PT429' using message = 'Recovery lookup limit reached';
  end if;

  return exists (
    select 1 from auth.users
    where lower(email) = normalized_email and deleted_at is null
  );
end;
$$;

revoke all on function gymbros_auth_private.recovery_account_exists(text) from public, anon, authenticated;
grant execute on function gymbros_auth_private.recovery_account_exists(text) to anon, authenticated;

create function public.recovery_account_exists(p_email text)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select gymbros_auth_private.recovery_account_exists(p_email);
$$;

revoke all on function public.recovery_account_exists(text) from public, anon, authenticated;
grant execute on function public.recovery_account_exists(text) to anon, authenticated;
