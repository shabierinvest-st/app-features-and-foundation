-- Companies that share one database without ever seeing each other. ONLY for an app that has customer companies and no
-- such thing yet. Never replace what the app already has.
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);
create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index company_members_user_idx on public.company_members (user_id);

-- Every policy asks these two. SECURITY DEFINER, so that a policy on company_members can use them without going round.
create function public.my_company_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.company_members where user_id = (select auth.uid())
$$;
create function public.my_admin_company_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.company_members where user_id = (select auth.uid()) and role = 'admin'
$$;

-- A new company and its first admin in one step. There is no other way to become an admin from the client.
create function public.create_company(_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  insert into public.companies (name) values (btrim(_name)) returning id into v_id;
  insert into public.company_members (company_id, user_id, role) values (v_id, auth.uid(), 'admin');
  return v_id;
end $$;

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
revoke all on public.companies, public.company_members from public, anon, authenticated;
grant select, update (name) on public.companies to authenticated;
grant select on public.company_members to authenticated;
grant all on public.companies, public.company_members to service_role;
create policy "own companies" on public.companies for select to authenticated
  using (id in (select public.my_company_ids()));
create policy "admins rename" on public.companies for update to authenticated
  using (id in (select public.my_admin_company_ids())) with check (id in (select public.my_admin_company_ids()));
create policy "own membership or admin" on public.company_members for select to authenticated
  using (user_id = (select auth.uid()) or company_id in (select public.my_admin_company_ids()));
revoke all on function public.my_company_ids(), public.my_admin_company_ids(), public.create_company(text)
  from public, anon;
grant execute on function public.my_company_ids(), public.my_admin_company_ids(), public.create_company(text)
  to authenticated, service_role;

-- On every table that belongs to a company:
--   company_id uuid not null references public.companies(id) on delete cascade
--   using (company_id in (select public.my_company_ids())) with check (the same)
