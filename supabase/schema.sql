create table queue (user_id uuid primary key, door text not null check (door in ('JENNIE','RUBY','JANE','KIM')), seen_at timestamptz not null default now());
create table rooms (id uuid primary key default gen_random_uuid(), a uuid not null, b uuid not null check (a <> b), door text not null,
  a_seen timestamptz not null default now(), b_seen timestamptz not null default now(), ended_at timestamptz);
create table messages (id bigint generated always as identity primary key, room_id uuid not null references rooms on delete cascade,
  sender uuid not null default auth.uid(), body text not null check (char_length(body) between 1 and 500), created_at timestamptz default now());
create table blocks (blocker uuid, blocked uuid, primary key (blocker, blocked));
create table reports (id bigint generated always as identity primary key, reporter uuid, reported uuid, transcript jsonb, created_at timestamptz default now());

alter table queue enable row level security;
alter table rooms enable row level security;
alter table messages enable row level security;
alter table blocks enable row level security;
alter table reports enable row level security;

create function is_member(r uuid) returns boolean language sql security definer set search_path = public as
$$ select exists(select 1 from rooms where id = r and auth.uid() in (a, b) and ended_at is null) $$;
create policy read_messages on messages for select to authenticated using (is_member(room_id));
create policy send_messages on messages for insert to authenticated with check (sender = auth.uid() and is_member(room_id));

-- End stale rooms and erase the messages of ended rooms
create function cleanup() returns void language sql security definer set search_path = public as $$
  update rooms set ended_at = now() where ended_at is null and least(a_seen, b_seen) < now() - interval '90 seconds';
  delete from messages where room_id in (select id from rooms where ended_at is not null);
  delete from queue where seen_at < now() - interval '15 seconds';
$$;
revoke execute on function cleanup() from public, anon, authenticated;

create function find_match(d text) returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); other uuid; r uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(1);
  perform cleanup();
  select id into r from rooms where me in (a, b) and ended_at is null;
  if r is not null then return r; end if;
  select user_id into other from queue q where q.door = d and q.user_id <> me
    and not exists (select 1 from blocks k where (k.blocker = me and k.blocked = q.user_id) or (k.blocker = q.user_id and k.blocked = me))
    order by random() limit 1;
  if other is null then
    insert into queue values (me, d, now()) on conflict (user_id) do update set door = d, seen_at = now();
    return null;
  end if;
  delete from queue where user_id in (me, other);
  insert into rooms (a, b, door) values (me, other, d) returning id into r;
  return r;
end $$;

create function leave() returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(1);
  delete from queue where user_id = auth.uid();
  update rooms set ended_at = now() where auth.uid() in (a, b) and ended_at is null;
  perform cleanup();
end $$;

create function ping(r uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update rooms set a_seen = case when a = auth.uid() then now() else a_seen end,
    b_seen = case when b = auth.uid() then now() else b_seen end
    where id = r and auth.uid() in (a, b) and ended_at is null;
  perform cleanup();
  return is_member(r);
end $$;

create function report(r uuid) returns void language plpgsql security definer set search_path = public as $$
declare other uuid;
begin
  select case when a = auth.uid() then b else a end into other from rooms where id = r and auth.uid() in (a, b) and ended_at is null;
  if other is null then raise exception 'room closed'; end if;
  insert into reports (reporter, reported, transcript)
    select auth.uid(), other, jsonb_agg(to_jsonb(m) order by m.id) from messages m where room_id = r;
  insert into blocks values (auth.uid(), other) on conflict do nothing;
  perform leave();
end $$;

alter publication supabase_realtime add table messages;
