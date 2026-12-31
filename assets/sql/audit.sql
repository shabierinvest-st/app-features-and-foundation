-- A log of who changed what, written by the database itself so that no code can skip it, and that nobody can edit.
-- No e-mail address and no values are stored unless a table asks for them: a log is personal data too.
create table public.audit_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  company_id uuid,
  entity text not null,
  entity_id uuid,
  action text not null,
  user_id uuid,
  changed text[],
  details jsonb
);
create index audit_events_company_idx on public.audit_events (company_id, at desc);

create function public.block_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% cannot be changed', tg_table_name;
end $$;
-- Use the same two triggers on any other table that must never change.
create trigger audit_events_append_only before update or delete on public.audit_events
  for each row execute function public.block_change();
create trigger audit_events_no_truncate before truncate on public.audit_events
  for each statement execute function public.block_change();

-- Arguments: the column with the company ('' when there is none), then the columns whose values may be logged.
create function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_changed text[];
  v_details jsonb;
begin
  if tg_op = 'UPDATE' then
    select array_agg(key order by key) into v_changed
      from jsonb_each(v_new) where value is distinct from v_old -> key;
    if v_changed is null then return null; end if;
  end if;
  select jsonb_object_agg(c, jsonb_strip_nulls(jsonb_build_object('from', v_old -> c, 'to', v_new -> c)))
    into v_details from unnest(tg_argv[1:]) c where v_new -> c is distinct from v_old -> c;
  insert into public.audit_events (company_id, entity, entity_id, action, user_id, changed, details)
  values (nullif(v_row ->> coalesce(tg_argv[0], ''), '')::uuid, tg_table_name, (v_row ->> 'id')::uuid,
    lower(tg_op), auth.uid(), v_changed, v_details);
  return null;
end $$;

alter table public.audit_events enable row level security;
revoke all on public.audit_events from public, anon, authenticated;
grant select on public.audit_events to authenticated;
grant select on public.audit_events to service_role;
revoke all on function public.block_change(), public.audit_row() from public, anon, authenticated;

-- Then, for this app: who may read the log, and a trigger on each table that is logged.
--   create policy "admins read the log" on public.audit_events for select to authenticated
--     using (company_id in (select public.my_admin_company_ids()));
--   create trigger orders_audit after insert or update or delete on public.orders
--     for each row execute function public.audit_row('company_id', 'status', 'price');
