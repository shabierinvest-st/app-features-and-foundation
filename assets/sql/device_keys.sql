-- A personal key for something outside the app, such as an iPhone Shortcut, that may do ONE thing for its owner and
-- read nothing. Shown once; only its sha256 is stored. A new key replaces the old one.
create table public.device_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  key_hash bytea not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
-- RLS without policies and no rights: the table is reached only through the functions.
alter table public.device_keys enable row level security;
revoke all on public.device_keys from public, anon, authenticated;
grant all on public.device_keys to service_role;

create function public.create_device_key() returns text
language plpgsql security definer set search_path = '' as $$
declare v_key text := 'key_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  insert into public.device_keys (user_id, key_hash) values (auth.uid(), sha256(convert_to(v_key, 'UTF8')))
  on conflict (user_id) do update set key_hash = excluded.key_hash, created_at = now(), last_used_at = null;
  return v_key;
end $$;
create function public.revoke_device_key() returns void
language sql security definer set search_path = '' as $$
  delete from public.device_keys where user_id = auth.uid()
$$;
create function public.device_key_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('created_at', created_at, 'last_used_at', last_used_at)
  from public.device_keys where user_id = auth.uid()
$$;
-- Who the key belongs to. No client role may run it; the app's own function below does. One answer for every mistake.
create function public.device_key_owner(_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  update public.device_keys set last_used_at = now()
    where key_hash = sha256(convert_to(coalesce(_key, ''), 'UTF8')) returning user_id into v_user;
  if v_user is null then raise exception 'Invalid key'; end if;
  return v_user;
end $$;
revoke all on function public.create_device_key(), public.revoke_device_key(), public.device_key_status(),
  public.device_key_owner(text) from public, anon, authenticated;
grant execute on function public.create_device_key(), public.revoke_device_key(), public.device_key_status()
  to authenticated;

-- The one thing the key may do. anon can call it, because the Shortcut is not signed in:
--   create function public.do_it_by_key(_key text, _what text) returns jsonb
--   language plpgsql security definer set search_path = '' as $f$
--   declare v_user uuid := public.device_key_owner(_key);
--   begin ... check _what against a fixed list, change v_user's own row, answer with a short message ... end $f$;
--   revoke all on function public.do_it_by_key(text, text) from public;
--   grant execute on function public.do_it_by_key(text, text) to anon, authenticated;
