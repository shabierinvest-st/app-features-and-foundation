-- Live position for people who are connected to a company (connections.sql) without being its members. Run it after
-- connections.sql and live_position.sql. Sharing needs an approved connection, and ends with it.
create or replace function public.may_share_position(_user_id uuid, _company_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_members where company_id = _company_id and user_id = _user_id)
    or exists (select 1 from public.company_connections
      where company_id = _company_id and user_id = _user_id and approved_at is not null)
$$;
create trigger position_company_left after delete on public.company_connections
  for each row execute function public.position_company_left();
