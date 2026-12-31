-- Erasing a person who has the right to it (GDPR article 17). Only the owner of the database can run it: no client role
-- may, and it lends nobody the owner's rights. It works through c_plan, takes the login, and then looks in every table
-- of `public` for the person's id and e-mail address. If anything is left, everything is rolled back.
--
--   select public.erase_account('person@example.com');                    -- shows what would happen, erases nothing
--   select public.erase_account('person@example.com', _confirm => true);  -- erases for good

-- The rows, table by table, where an id or the address stands in a uuid, text or json column. The tables are read from
-- the catalogue, so a new table is included by itself.
create function public.erasure_count(_ids uuid[], _email text) returns jsonb
language plpgsql set search_path = public, pg_temp as $$
declare v_table record; v_rows bigint; v_result jsonb := '{}'::jsonb;
begin
  for v_table in
    select c.relname as name, string_agg(case
        when a.atttypid = 'uuid'::regtype then format('%I = any($1)', a.attname)
        when a.atttypid in ('text'::regtype, 'varchar'::regtype)
          then format('(lower(%1$I) = $2 or %1$I = any($1::text[]))', a.attname)
        else format('(position(to_json($2)::text in lower(%1$I::text)) > 0
          or exists (select 1 from unnest($1) i where position(i::text in %1$I::text) > 0))', a.attname) end, ' or ') as hit
    from pg_attribute a join pg_class c on c.oid = a.attrelid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped
      and a.atttypid in ('uuid'::regtype, 'text'::regtype, 'varchar'::regtype, 'jsonb'::regtype, 'json'::regtype)
    group by c.relname order by c.relname
  loop
    execute format('select count(*) from public.%I where %s', v_table.name, v_table.hit) into v_rows using _ids, _email;
    if v_rows > 0 then v_result := v_result || jsonb_build_object(v_table.name, v_rows); end if;
  end loop;
  return v_result;
end $$;

create function public.erase_account(_email text, _confirm boolean default false) returns jsonb
language plpgsql set search_path = public, pg_temp set lock_timeout = '10s' as $$
declare
  -- FILL IN FOR THIS APP: every table where the person's id does not disappear by itself with the login (cascade).
  -- "delete" removes the row. "clear" empties the column and keeps the row, for what belongs to someone else, such as
  -- a company's log. A table that is missing here is not forgotten: the routine then refuses to finish and names it.
  c_plan constant jsonb := '[
    {"table": "audit_events", "column": "user_id", "do": "clear"}
  ]';
  v_email text := lower(btrim(coalesce(_email, '')));
  v_user uuid; v_step record; v_lock record; v_locks text[] := '{}'; v_sql text;
  v_before jsonb; v_left jsonb; v_files bigint := 0;
begin
  begin
    select id into strict v_user from auth.users where lower(email) = v_email for update;
  exception
    when no_data_found then raise exception 'No account has that e-mail address';
    when too_many_rows then raise exception 'More than one account has that e-mail address';
  end;
  v_before := public.erasure_count(array[v_user], v_email);
  if to_regclass('storage.objects') is not null then
    execute 'select count(*) from storage.objects where owner_id = $1 or name like $1 || ''/%'' or name like ''%/'' || $1 || ''/%'''
      into v_files using v_user::text;
  end if;

  begin
    -- Locks such as block_change() are off only inside this transaction, and only on the tables in the plan.
    for v_lock in
      select distinct c.relname, t.tgname from jsonb_array_elements(c_plan) p
        join pg_class c on c.relname = p ->> 'table' and c.relnamespace = 'public'::regnamespace
        join pg_trigger t on t.tgrelid = c.oid and not t.tgisinternal and t.tgenabled = 'O'
    loop
      execute format('alter table public.%I disable trigger %I', v_lock.relname, v_lock.tgname);
      v_locks := v_locks || format('alter table public.%I enable trigger %I', v_lock.relname, v_lock.tgname);
    end loop;
    for v_step in select p ->> 'table' as tab, p ->> 'column' as col, p ->> 'do' as what
      from jsonb_array_elements(c_plan) with ordinality x(p, n) order by n
    loop
      execute format(case v_step.what
        when 'delete' then 'delete from public.%1$I where %2$I = $1'
        when 'clear' then 'update public.%1$I set %2$I = null where %2$I = $1' end, v_step.tab, v_step.col) using v_user;
    end loop;
    if to_regclass('auth.audit_log_entries') is not null then
      delete from auth.audit_log_entries where position(v_user::text in payload::text) > 0
        or position(to_json(v_email)::text in lower(payload::text)) > 0;
    end if;
    delete from auth.users where id = v_user;
    foreach v_sql in array v_locks loop execute v_sql; end loop;
    v_left := public.erasure_count(array[v_user], v_email);
    -- Without _confirm everything above is undone here. The answer still says exactly what it did.
    if _confirm is not true then raise exception using errcode = 'P0E00', message = 'preview'; end if;
  exception when sqlstate 'P0E00' then null;
  end;

  if _confirm is true and v_files > 0 then
    raise exception 'Nothing was erased: remove the % files the person has uploaded first', v_files;
  end if;
  if _confirm is true and v_left <> '{}'::jsonb then
    raise exception 'Nothing was erased: rows would be left in %', v_left;
  end if;
  return jsonb_build_object('erased', _confirm is true, 'rows_with_the_person', v_before,
    'rows_left_add_to_the_plan', v_left, 'uploaded_files_to_remove_first', v_files);
end $$;

revoke all on function public.erasure_count(uuid[], text), public.erase_account(text, boolean)
  from public, anon, authenticated, service_role;
