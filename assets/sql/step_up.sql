-- "Confirm that it is you" before something sensitive is changed: true when the person has signed in again within the
-- last five minutes. An unlocked phone alone is then not enough. Someone who has an authenticator app must use it.
create function public.confirmed_recently() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_amr jsonb := coalesce(auth.jwt() -> 'amr', '[]'::jsonb); v_app boolean;
begin
  if auth.uid() is null or jsonb_typeof(v_amr) <> 'array' then return false; end if;
  select exists (select 1 from auth.mfa_factors f
    where f.user_id = auth.uid() and f.status = 'verified' and f.factor_type = 'totp') into v_app;
  return exists (
    select 1 from jsonb_array_elements(v_amr) a
    where jsonb_typeof(a) = 'object' and (a ->> 'timestamp') ~ '^[0-9]+$'
      and (a ->> 'timestamp')::bigint >= extract(epoch from now())::bigint - 300
      and (a ->> 'method' = 'totp' or (not v_app and a ->> 'method' = 'password')));
end $$;
revoke all on function public.confirmed_recently() from public, anon, authenticated;

-- First in every SECURITY DEFINER function that changes something sensitive:
--   if not public.confirmed_recently() then raise exception 'Confirm that it is you first'; end if;
-- The client shows the question, calls supabase.auth.signInWithPassword (or mfa.challengeAndVerify) and tries again.
-- Take away the client's own right to update those columns, otherwise the check can be walked around.
