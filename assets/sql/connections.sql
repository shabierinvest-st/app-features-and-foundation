-- Someone outside a company, such as a freelancer, a supplier or a customer, asks to be connected and the company says
-- yes. Needs tenancy.sql. Until then each sees only the other's name. Either one can end it at any time.
create table public.company_connections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  person_name text not null check (char_length(btrim(person_name)) between 1 and 120),
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  unique (company_id, user_id)
);
create index company_connections_user_idx on public.company_connections (user_id);

alter table public.company_connections enable row level security;
revoke all on public.company_connections from public, anon, authenticated;
grant select, delete on public.company_connections to authenticated;
grant all on public.company_connections to service_role;
create policy "the person and the company" on public.company_connections for select to authenticated
  using (user_id = (select auth.uid()) or company_id in (select public.my_admin_company_ids()));
create policy "either one ends it" on public.company_connections for delete to authenticated
  using (user_id = (select auth.uid()) or company_id in (select public.my_admin_company_ids()));

-- Names only, at most 20, and only when at least two characters are searched for.
create function public.search_companies(_query text) returns table (id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name from public.companies c
  where auth.uid() is not null and char_length(btrim(coalesce(_query, ''))) >= 2
    and position(lower(btrim(_query)) in lower(c.name)) > 0
  order by c.name, c.id limit 20
$$;
create function public.request_connection(_company_id uuid, _name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if not exists (select 1 from public.companies where id = _company_id) then
    raise exception 'There is no such company';
  end if;
  if (select count(*) from public.company_connections where user_id = auth.uid() and approved_at is null) >= 5 then
    raise exception 'You have too many unanswered requests. Take one back first.';
  end if;
  insert into public.company_connections (company_id, user_id, person_name)
    values (_company_id, auth.uid(), btrim(_name)) on conflict (company_id, user_id) do nothing returning id into v_id;
  if v_id is null then raise exception 'You have already asked, or are already connected'; end if;
  return v_id;
end $$;
create function public.approve_connection(_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.company_connections set approved_at = coalesce(approved_at, now())
    where id = _id and company_id in (select public.my_admin_company_ids());
  if not found then raise exception 'There is no such request'; end if;
end $$;
-- The person's own list, with the names of the companies, which the person cannot read otherwise.
create function public.my_connections()
returns table (id uuid, company_id uuid, company_name text, requested_at timestamptz, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select x.id, x.company_id, c.name, x.requested_at, x.approved_at
  from public.company_connections x join public.companies c on c.id = x.company_id
  where x.user_id = auth.uid() order by c.name
$$;
-- For the policies of what the two share. Only an approved connection opens anything:
--   using (company_id in (select public.my_connected_company_ids()))
create function public.my_connected_company_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.company_connections where user_id = auth.uid() and approved_at is not null
$$;

revoke all on function public.search_companies(text), public.request_connection(uuid, text),
  public.approve_connection(uuid), public.my_connections(), public.my_connected_company_ids()
  from public, anon, authenticated;
grant execute on function public.search_companies(text), public.request_connection(uuid, text),
  public.approve_connection(uuid), public.my_connections(), public.my_connected_company_ids() to authenticated;
