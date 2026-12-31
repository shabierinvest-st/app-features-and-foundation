-- "Confirm that it is you" before something sensitive is changed: true when the person has signed in again within the
-- last five minutes. An unlocked phone alone is then not enough. The page side is confirm.tsx.
--
-- An authenticator app counts instead of the password, but only one that was registered with the password first.
-- Otherwise someone with an unlocked phone could connect an app of their own and confirm with that.
create table public.authenticators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  factor_id uuid not null,
  created_at timestamptz not null default now()
);
-- RLS without policies and no rights: the table is reached only through the functions.
alter table public.authenticators enable row level security;
revoke all on public.authenticators from public, anon, authenticated;
grant all on public.authenticators to service_role;

-- The app that counts right now, or null when the password does. The session does not say WHICH app gave the code, so a
-- second app on the account means that neither counts.
create function public.my_authenticator() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.factor_id from public.authenticators a
  where a.user_id = auth.uid()
    and exists (select 1 from auth.mfa_factors f where f.id = a.factor_id and f.user_id = a.user_id
      and f.factor_type::text = 'totp' and f.status::text = 'verified')
    and not exists (select 1 from auth.mfa_factors f where f.id <> a.factor_id and f.user_id = a.user_id
      and f.factor_type::text = 'totp' and f.status::text = 'verified')
$$;

create function public.confirmed_recently() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_amr jsonb := coalesce(auth.jwt() -> 'amr', '[]'::jsonb);
  v_method text := case when public.my_authenticator() is null then 'password' else 'totp' end;
begin
  if auth.uid() is null or jsonb_typeof(v_amr) <> 'array' then return false; end if;
  return exists (
    select 1 from jsonb_array_elements(v_amr) a
    where jsonb_typeof(a) = 'object' and a ->> 'method' = v_method and (a ->> 'timestamp') ~ '^[0-9]+$'
      and (a ->> 'timestamp')::bigint >= extract(epoch from now())::bigint - 300);
end $$;

create function public.register_authenticator(_factor_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_authenticator() is not null then raise exception 'Remove the connected app first'; end if;
  if not public.confirmed_recently() then raise exception 'Confirm that it is you first'; end if;
  if not exists (select 1 from auth.mfa_factors where id = _factor_id and user_id = auth.uid()
    and factor_type::text = 'totp' and status::text = 'verified') then
    raise exception 'The app is not connected yet';
  end if;
  insert into public.authenticators (user_id, factor_id) values (auth.uid(), _factor_id)
  on conflict (user_id) do update set factor_id = excluded.factor_id, created_at = now();
end $$;
create function public.unregister_authenticator() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.confirmed_recently() then raise exception 'Confirm that it is you first'; end if;
  delete from public.authenticators where user_id = auth.uid();
end $$;

revoke all on function public.my_authenticator(), public.confirmed_recently(), public.register_authenticator(uuid),
  public.unregister_authenticator() from public, anon, authenticated;
grant execute on function public.my_authenticator(), public.register_authenticator(uuid),
  public.unregister_authenticator() to authenticated;

-- First in every SECURITY DEFINER function that changes something sensitive:
--   if not public.confirmed_recently() then raise exception 'Confirm that it is you first'; end if;
-- Take away the client's own right to update those columns, otherwise the check can be walked around.
