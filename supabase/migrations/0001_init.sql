-- Sistem Informasi Manajemen Antrian Layanan Akademik
-- Jalankan sekali di Supabase SQL Editor (atau `supabase db push`).

create type public.user_role as enum ('mahasiswa', 'petugas', 'admin');
create type public.ticket_status as enum ('waiting', 'called', 'serving', 'done', 'skipped', 'cancelled');

-- ───────────── Tabel ─────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  nim text unique,
  role public.user_role not null default 'mahasiswa',
  phone text,
  telegram_chat_id bigint unique,
  notify_whatsapp boolean not null default false,
  notify_telegram boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[A-Z]{1,3}$'),
  name text not null,
  avg_minutes int not null default 10 check (avg_minutes between 1 and 240),
  daily_quota int check (daily_quota > 0),
  is_active boolean not null default true
);

create table public.counters (
  id bigint generated always as identity primary key,
  name text not null unique,
  is_active boolean not null default true
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  near_threshold int not null default 3 check (near_threshold between 1 and 20),
  open_time time,   -- null = tanpa batasan jam (WIB)
  close_time time
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  service_id bigint not null references public.services (id),
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_date date not null,
  seq int not null,
  code text not null,
  status public.ticket_status not null default 'waiting',
  counter_id bigint references public.counters (id),
  served_by uuid references public.profiles (id) on delete set null,
  near_notified boolean not null default false,
  call_count int not null default 0,
  created_at timestamptz not null default now(),
  called_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  unique (service_id, service_date, seq)
);

-- Satu mahasiswa hanya boleh punya satu tiket aktif per layanan per hari.
create unique index tickets_one_active_per_user
  on public.tickets (user_id, service_id, service_date)
  where status in ('waiting', 'called', 'serving');
-- Satu loket hanya melayani satu tiket pada satu waktu.
create unique index tickets_one_active_per_counter
  on public.tickets (counter_id, service_date)
  where status in ('called', 'serving');
create index tickets_queue_idx on public.tickets (service_date, service_id, status, seq);

-- Outbox notifikasi: ditulis dalam transaksi yang sama dengan perubahan antrian.
create table public.notifications (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'telegram')),
  event text not null check (event in ('created', 'near', 'called', 'skipped', 'done')),
  payload jsonb not null,
  dedupe_key text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'expired')),
  attempts int not null default 0,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notifications_pending_idx on public.notifications (status, next_attempt_at);

create table public.telegram_link_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null
);

-- Satu-satunya tabel yang disiarkan lewat Realtime: tanpa data pribadi.
create table public.board_signal (
  id int primary key default 1 check (id = 1),
  version bigint not null default 0
);

insert into public.settings (id) values (1);
insert into public.board_signal (id) values (1);

-- ───────────── Fungsi pembantu ─────────────

create function public.today_wib() returns date
language sql stable as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('petugas', 'admin'))
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Peran TIDAK pernah dibaca dari metadata pendaftaran.
  insert into public.profiles (id, full_name, nim, phone, notify_whatsapp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'nim', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce((new.raw_user_meta_data ->> 'notify_whatsapp')::boolean, false)
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.bump_board() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.board_signal set version = version + 1 where id = 1;
  return null;
end $$;

create trigger tickets_bump_board after insert or update or delete on public.tickets
  for each statement execute function public.bump_board();
create trigger services_bump_board after insert or update on public.services
  for each statement execute function public.bump_board();

create function public.enqueue_notification(p_ticket uuid, p_event text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.tickets;
  p public.profiles;
  data jsonb;
  key text;
begin
  select * into t from public.tickets where id = p_ticket;
  select * into p from public.profiles where id = t.user_id;
  data := jsonb_build_object(
    'name', p.full_name,
    'code', t.code,
    'service', (select name from public.services where id = t.service_id),
    'counter', (select name from public.counters where id = t.counter_id),
    'ahead', (select count(*) from public.tickets w
              where w.service_id = t.service_id and w.service_date = t.service_date
                and w.status = 'waiting' and w.seq < t.seq));
  key := t.id || ':' || p_event || ':' || t.call_count;

  if p.notify_whatsapp and p.phone is not null then
    insert into public.notifications (ticket_id, user_id, channel, event, payload, dedupe_key)
    values (t.id, p.id, 'whatsapp', p_event, data, key || ':wa')
    on conflict (dedupe_key) do nothing;
  end if;
  if p.notify_telegram and p.telegram_chat_id is not null then
    insert into public.notifications (ticket_id, user_id, channel, event, payload, dedupe_key)
    values (t.id, p.id, 'telegram', p_event, data, key || ':tg')
    on conflict (dedupe_key) do nothing;
  end if;
end $$;

-- Beri tahu tiket yang sudah masuk N terdepan (sekali per tiket).
create function public.notify_near(p_service bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    select id, near_notified from public.tickets
    where service_id = p_service and service_date = public.today_wib() and status = 'waiting'
    order by seq
    limit (select near_threshold from public.settings where id = 1)
  loop
    if not r.near_notified then
      update public.tickets set near_notified = true where id = r.id;
      perform public.enqueue_notification(r.id, 'near');
    end if;
  end loop;
end $$;

-- ───────────── RPC mahasiswa ─────────────

create function public.take_ticket(p_service_id bigint) returns public.tickets
language plpgsql security definer set search_path = '' as $$
declare
  s public.services;
  cfg public.settings;
  d date := public.today_wib();
  now_wib time := (now() at time zone 'Asia/Jakarta')::time;
  n int;
  ahead int;
  t public.tickets;
begin
  if auth.uid() is null then raise exception 'Anda harus masuk terlebih dahulu'; end if;

  select * into s from public.services where id = p_service_id and is_active;
  if not found then raise exception 'Layanan tidak tersedia'; end if;

  select * into cfg from public.settings where id = 1;
  if (cfg.open_time is not null and now_wib < cfg.open_time)
     or (cfg.close_time is not null and now_wib > cfg.close_time) then
    raise exception 'Di luar jam layanan';
  end if;

  -- Serialisasi penomoran per layanan per hari agar tidak ada nomor ganda.
  perform pg_advisory_xact_lock(p_service_id::int, (d - date '2000-01-01'));

  if exists (select 1 from public.tickets
             where user_id = auth.uid() and service_id = p_service_id and service_date = d
               and status in ('waiting', 'called', 'serving')) then
    raise exception 'Anda masih memiliki antrian aktif pada layanan ini';
  end if;

  select coalesce(max(seq), 0) + 1 into n from public.tickets
  where service_id = p_service_id and service_date = d;

  if s.daily_quota is not null and n > s.daily_quota then
    raise exception 'Kuota layanan hari ini sudah habis';
  end if;

  select count(*) into ahead from public.tickets
  where service_id = p_service_id and service_date = d and status = 'waiting';

  insert into public.tickets (service_id, user_id, service_date, seq, code, near_notified)
  values (p_service_id, auth.uid(), d, n, s.code || '-' || lpad(n::text, 3, '0'),
          ahead < cfg.near_threshold)
  returning * into t;

  perform public.enqueue_notification(t.id, 'created');
  return t;
end $$;

create function public.cancel_ticket(p_ticket_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare svc bigint;
begin
  update public.tickets set status = 'cancelled', finished_at = now()
  where id = p_ticket_id and user_id = auth.uid() and status = 'waiting'
  returning service_id into svc;
  if not found then raise exception 'Antrian tidak dapat dibatalkan'; end if;
  perform public.notify_near(svc);
end $$;

create function public.my_tickets()
returns table (id uuid, code text, service_name text, status public.ticket_status,
               counter_name text, ahead int, estimate_minutes int, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.id, t.code, s.name, t.status, c.name,
         a.ahead,
         -- Estimasi = (antrian di depan + yang sedang dilayani) x rata-rata durasi / loket aktif
         case when t.status = 'waiting'
              then ceil((a.ahead + a.busy)::numeric * s.avg_minutes / greatest(a.busy, 1))::int
              else 0 end,
         t.created_at
  from public.tickets t
  join public.services s on s.id = t.service_id
  left join public.counters c on c.id = t.counter_id
  cross join lateral (
    select
      (count(*) filter (where w.status = 'waiting' and w.seq < t.seq))::int as ahead,
      (count(*) filter (where w.status in ('called', 'serving')))::int as busy
    from public.tickets w
    where w.service_id = t.service_id and w.service_date = t.service_date
  ) a
  where t.user_id = auth.uid() and t.service_date = public.today_wib()
  order by t.created_at desc
$$;

create function public.public_board()
returns table (service_id bigint, service_name text, waiting int, current_code text, counter_name text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name,
         (select count(*)::int from public.tickets t
          where t.service_id = s.id and t.service_date = public.today_wib() and t.status = 'waiting'),
         cur.code, cur.name
  from public.services s
  left join lateral (
    select t.code, c.name from public.tickets t
    join public.counters c on c.id = t.counter_id
    where t.service_id = s.id and t.service_date = public.today_wib()
      and t.status in ('called', 'serving')
    order by t.called_at desc limit 1
  ) cur on true
  where s.is_active
  order by s.code
$$;

-- ───────────── RPC petugas ─────────────

create function public.call_next(p_counter_id bigint, p_service_id bigint) returns public.tickets
language plpgsql security definer set search_path = '' as $$
declare t public.tickets;
begin
  if not public.is_staff() then raise exception 'Akses ditolak'; end if;
  if not exists (select 1 from public.counters where id = p_counter_id and is_active) then
    raise exception 'Loket tidak aktif';
  end if;
  if exists (select 1 from public.tickets
             where counter_id = p_counter_id and service_date = public.today_wib()
               and status in ('called', 'serving')) then
    raise exception 'Selesaikan antrian di loket ini terlebih dahulu';
  end if;

  -- FIFO; SKIP LOCKED mencegah dua petugas memanggil tiket yang sama.
  select * into t from public.tickets
  where service_id = p_service_id and service_date = public.today_wib() and status = 'waiting'
  order by seq
  limit 1
  for update skip locked;
  if not found then raise exception 'Tidak ada antrian menunggu'; end if;

  update public.tickets
  set status = 'called', counter_id = p_counter_id, served_by = auth.uid(),
      called_at = now(), call_count = 1
  where id = t.id returning * into t;

  perform public.enqueue_notification(t.id, 'called');
  perform public.notify_near(p_service_id);
  return t;
end $$;

-- p_action: recall | start | finish | skip
create function public.update_ticket(p_ticket_id uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tickets;
begin
  if not public.is_staff() then raise exception 'Akses ditolak'; end if;
  select * into t from public.tickets where id = p_ticket_id for update;
  if not found then raise exception 'Tiket tidak ditemukan'; end if;

  if p_action = 'recall' and t.status = 'called' then
    if t.call_count >= 3 then raise exception 'Batas pemanggilan 3 kali sudah tercapai'; end if;
    update public.tickets set call_count = call_count + 1 where id = t.id;
    perform public.enqueue_notification(t.id, 'called');
  elsif p_action = 'start' and t.status = 'called' then
    update public.tickets set status = 'serving', started_at = now() where id = t.id;
  elsif p_action = 'finish' and t.status = 'serving' then
    update public.tickets set status = 'done', finished_at = now() where id = t.id;
    perform public.enqueue_notification(t.id, 'done');
  elsif p_action = 'skip' and t.status = 'called' then
    update public.tickets set status = 'skipped', finished_at = now() where id = t.id;
    perform public.enqueue_notification(t.id, 'skipped');
  else
    raise exception 'Perubahan status tidak valid';
  end if;
end $$;

-- ───────────── Telegram, admin, laporan ─────────────

create function public.create_telegram_link_token() returns text
language plpgsql security definer set search_path = '' as $$
declare tok text := replace(gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'Anda harus masuk terlebih dahulu'; end if;
  delete from public.telegram_link_tokens where user_id = auth.uid();
  insert into public.telegram_link_tokens values (tok, auth.uid(), now() + interval '10 minutes');
  return tok;
end $$;

create function public.link_telegram(p_token text, p_chat_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  delete from public.telegram_link_tokens
  where token = p_token and expires_at > now() returning user_id into uid;
  if uid is null then return false; end if;
  update public.profiles set telegram_chat_id = null where telegram_chat_id = p_chat_id;
  update public.profiles set telegram_chat_id = p_chat_id, notify_telegram = true where id = uid;
  return true;
end $$;

create function public.unlink_telegram() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set telegram_chat_id = null where id = auth.uid()
$$;

create function public.set_user_role(p_nim_or_email text, p_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Akses ditolak'; end if;
  select p.id into uid from public.profiles p join auth.users u on u.id = p.id
  where p.nim = p_nim_or_email or lower(u.email) = lower(p_nim_or_email);
  if uid is null then raise exception 'Pengguna tidak ditemukan'; end if;
  if uid = auth.uid() then raise exception 'Tidak dapat mengubah peran sendiri'; end if;
  update public.profiles set role = p_role where id = uid;
end $$;

-- Data mentah untuk analisis penelitian (waktu tunggu & lama pelayanan).
create function public.report_tickets(p_from date, p_to date)
returns table (service_date date, code text, service_name text, status public.ticket_status,
               created_at timestamptz, called_at timestamptz, started_at timestamptz,
               finished_at timestamptz, wait_minutes numeric, service_minutes numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Akses ditolak'; end if;
  return query
    select t.service_date, t.code, s.name, t.status,
           t.created_at, t.called_at, t.started_at, t.finished_at,
           round((extract(epoch from t.called_at - t.created_at) / 60)::numeric, 2),
           case when t.status = 'done'
                then round((extract(epoch from t.finished_at - t.started_at) / 60)::numeric, 2) end
    from public.tickets t join public.services s on s.id = t.service_id
    where t.service_date between p_from and p_to
    order by t.service_date, t.created_at;
end $$;

-- ───────────── Dispatcher notifikasi (service role) ─────────────

create function public.claim_notifications(p_limit int default 20)
returns setof public.notifications
language plpgsql security definer set search_path = '' as $$
begin
  -- Pesan yang sudah basi tidak dikirim.
  update public.notifications set status = 'expired'
  where status in ('pending', 'sending') and created_at < now() - interval '30 minutes';

  return query
    update public.notifications n
    set status = 'sending', attempts = n.attempts + 1, locked_at = now()
    where n.id in (
      select id from public.notifications
      where (status = 'pending' and next_attempt_at <= now())
         or (status = 'sending' and locked_at < now() - interval '2 minutes' and attempts < 3)
      order by id
      limit p_limit
      for update skip locked)
    returning n.*;
end $$;

-- ───────────── Hak akses & RLS ─────────────

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.services, public.counters, public.settings, public.board_signal
  to anon, authenticated;
grant insert, update on public.services, public.counters to authenticated;
grant update on public.settings to authenticated;
grant select on public.profiles, public.tickets, public.notifications to authenticated;
grant update (full_name, phone, notify_whatsapp, notify_telegram) on public.profiles to authenticated;

grant execute on function public.today_wib(), public.is_staff(), public.is_admin(),
  public.public_board() to anon, authenticated;
grant execute on function
  public.take_ticket(bigint), public.cancel_ticket(uuid), public.my_tickets(),
  public.call_next(bigint, bigint), public.update_ticket(uuid, text),
  public.create_telegram_link_token(), public.unlink_telegram(),
  public.set_user_role(text, public.user_role), public.report_tickets(date, date)
  to authenticated;
grant execute on function public.link_telegram(text, bigint), public.claim_notifications(int)
  to service_role;

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.counters enable row level security;
alter table public.settings enable row level security;
alter table public.tickets enable row level security;
alter table public.notifications enable row level security;
alter table public.telegram_link_tokens enable row level security;
alter table public.board_signal enable row level security;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy services_read on public.services for select using (true);
create policy services_insert on public.services for insert to authenticated with check (public.is_admin());
create policy services_update on public.services for update to authenticated using (public.is_admin());
create policy counters_read on public.counters for select using (true);
create policy counters_insert on public.counters for insert to authenticated with check (public.is_admin());
create policy counters_update on public.counters for update to authenticated using (public.is_admin());
create policy settings_read on public.settings for select using (true);
create policy settings_update on public.settings for update to authenticated using (public.is_admin());

create policy tickets_read on public.tickets for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy board_read on public.board_signal for select using (true);

alter publication supabase_realtime add table public.board_signal;

-- ───────────── Data awal ─────────────
insert into public.services (code, name, avg_minutes) values
  ('A', 'Surat Akademik', 10),
  ('B', 'Administrasi KRS', 15),
  ('C', 'Kelulusan dan Wisuda', 15),
  ('D', 'Informasi Akademik', 5);
insert into public.counters (name) values ('Loket 1'), ('Loket 2');
