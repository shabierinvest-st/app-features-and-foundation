-- Live position that the person decides over. Needs tenancy.sql. A company sees where someone is only while that person
-- has said yes to that very company, and only the latest place: there is no trail to look back at.
-- People who are connected to a company (connections.sql) without being its members: run live_position_connections.sql too.
create table public.position_sharing (
  user_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  allowed_at timestamptz not null default now(),
  primary key (user_id, company_id)
);
create table public.positions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy_m real,
  recorded_at timestamptz not null default now()
);

alter table public.position_sharing enable row level security;
alter table public.positions enable row level security;
revoke all on public.position_sharing, public.positions from public, anon, authenticated;
grant select on public.position_sharing, public.positions to authenticated;
grant all on public.position_sharing, public.positions to service_role;
create policy "own choice, and the company it is about" on public.position_sharing for select to authenticated
  using (user_id = (select auth.uid()) or company_id in (select public.my_admin_company_ids()));
-- After a quarter of an hour the place says nothing about now, and is no longer shown.
create policy "own place, and the companies that may see it" on public.positions for select to authenticated
  using (user_id = (select auth.uid()) or (recorded_at > now() - interval '15 minutes' and user_id in (
    select s.user_id from public.position_sharing s where s.company_id in (select public.my_admin_company_ids()))));

create function public.may_share_position(_user_id uuid, _company_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_members where company_id = _company_id and user_id = _user_id)
$$;
create function public.share_position(_company_id uuid, _allowed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if _allowed is true then
    if public.may_share_position(auth.uid(), _company_id) is not true then
      raise exception 'You do not belong to that company';
    end if;
    insert into public.position_sharing (user_id, company_id) values (auth.uid(), _company_id) on conflict do nothing;
  else
    delete from public.position_sharing where user_id = auth.uid() and company_id = _company_id;
  end if;
end $$;

create function public.report_position(_lat double precision, _lng double precision, _accuracy double precision)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.position_sharing where user_id = auth.uid()) then
    raise exception 'You do not share your position with anyone';
  end if;
  -- FIT TO THE APP: refuse here too when the work, the trip or the delivery is not going on.
  insert into public.positions (user_id, lat, lng, accuracy_m, recorded_at)
  values (auth.uid(), _lat, _lng, case when _accuracy between 0 and 100000 then _accuracy::real end, now())
  on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
    accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
end $$;
-- Call this where the work ends, best from a trigger on the app's own table, so that no page can forget it.
create function public.stop_position() returns void
language sql security definer set search_path = '' as $$
  delete from public.positions where user_id = auth.uid()
$$;

-- Whoever leaves the company stops sharing by that.
create function public.position_company_left() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.may_share_position(old.user_id, old.company_id) then
    delete from public.position_sharing where user_id = old.user_id and company_id = old.company_id;
  end if;
  return null;
end $$;
create trigger position_company_left after delete on public.company_members
  for each row execute function public.position_company_left();
-- The place is erased when nobody may see it any longer.
create function public.position_sharing_ended() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.positions p where p.user_id = old.user_id
    and not exists (select 1 from public.position_sharing s where s.user_id = old.user_id);
  return null;
end $$;
create trigger position_sharing_ended after delete on public.position_sharing
  for each row execute function public.position_sharing_ended();

revoke all on function public.share_position(uuid, boolean), public.stop_position(), public.position_sharing_ended(),
  public.position_company_left(), public.may_share_position(uuid, uuid),
  public.report_position(double precision, double precision, double precision) from public, anon, authenticated;
grant execute on function public.share_position(uuid, boolean), public.stop_position(),
  public.report_position(double precision, double precision, double precision) to authenticated;
