-- The picture in the round menu button. It belongs to the login and only its owner can read, change or remove it.
-- The app crops and shrinks it on the phone before it is sent, so the original, with its place and time, never leaves
-- the phone. That is why the limit is low and only JPEG is accepted ('/9j/' is how every JPEG begins in base64).
create table public.profile_pictures (
  user_id uuid primary key references auth.users(id) on delete cascade,
  jpeg text not null
    constraint profile_pictures_size check (length(jpeg) <= 100000)
    constraint profile_pictures_jpeg check (jpeg ~ '^/9j/[A-Za-z0-9+/]+={0,2}$')
);
alter table public.profile_pictures enable row level security;
-- The default rights of the database otherwise give the client roles everything on a new table.
revoke all on public.profile_pictures from public, anon, authenticated;
grant select, insert, update, delete on public.profile_pictures to authenticated;
grant all on public.profile_pictures to service_role;
create policy "own picture" on public.profile_pictures for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
