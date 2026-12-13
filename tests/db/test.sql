\set ON_ERROR_STOP on

create function public.expect_error(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'OK   %', label; return; end;
  raise exception 'GAGAL %', label;
end $$;
create function public.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'GAGAL %', label; end if;
  raise notice 'OK   %', label;
end $$;
grant execute on function public.expect_error(text, text), public.ok(boolean, text)
  to anon, authenticated, service_role;

insert into auth.users
select ('00000000-0000-0000-0000-00000000000' || i)::uuid, 'u' || i || '@test.id',
       jsonb_build_object('full_name', 'User ' || i, 'nim', 'N' || i, 'phone', '0812000000' || i,
                          'notify_whatsapp', true, 'role', 'admin')
from generate_series(1, 7) i;

select ok((select count(*) from profiles where role = 'mahasiswa') = 7,
          'peran dari metadata pendaftaran diabaikan');
update profiles set role = 'petugas' where nim = 'N6';
update profiles set role = 'admin' where nim = 'N7';
update settings set near_threshold = 2;

set role authenticated;

-- Lima mahasiswa mengambil nomor
set test.uid = '00000000-0000-0000-0000-000000000001'; select code from take_ticket(1);
select expect_error('select take_ticket(1)', 'tiket aktif ganda ditolak');
set test.uid = '00000000-0000-0000-0000-000000000002'; select code from take_ticket(1);
set test.uid = '00000000-0000-0000-0000-000000000003'; select code from take_ticket(1);
set test.uid = '00000000-0000-0000-0000-000000000004'; select code from take_ticket(1);
set test.uid = '00000000-0000-0000-0000-000000000005'; select code from take_ticket(1);
select ok((select ahead = 4 and estimate_minutes = 40 and code = 'A-005' from my_tickets()),
          'posisi dan estimasi tiket ke-5');

-- Keamanan
select ok((select count(*) from tickets) = 1, 'RLS: mahasiswa hanya melihat tiketnya');
select ok((select count(*) from profiles) = 1, 'RLS: mahasiswa hanya melihat profilnya');
select expect_error('select call_next(1, 1)', 'mahasiswa tidak dapat memanggil antrian');
select expect_error('update profiles set role = ''admin''', 'mahasiswa tidak dapat menaikkan peran');
select expect_error('update profiles set telegram_chat_id = 1', 'chat id tidak dapat diubah langsung');
select expect_error('update tickets set status = ''done''', 'tiket tidak dapat diubah langsung');
select expect_error('select claim_notifications(10)', 'outbox tidak dapat diklaim pengguna');
select expect_error('select enqueue_notification(gen_random_uuid(), ''called'')', 'fungsi internal tertutup');
select expect_error('select link_telegram(''x'', 1)', 'link_telegram hanya service role');
select expect_error('select * from telegram_link_tokens', 'token Telegram tertutup');
select expect_error('select * from report_tickets(today_wib(), today_wib())', 'laporan hanya staf');
with x as (update services set name = 'x' returning 1)
select ok((select count(*) from x) = 0, 'mahasiswa tidak dapat mengubah layanan');

-- Alur petugas
set test.uid = '00000000-0000-0000-0000-000000000006';
select ok((select code from call_next(1, 1)) = 'A-001', 'FIFO: A-001 dipanggil pertama');
select expect_error('select call_next(1, 1)', 'loket sibuk tidak dapat memanggil lagi');
select ok((select code from call_next(2, 1)) = 'A-002', 'loket 2 mendapat A-002');
select update_ticket((select id from tickets where code = 'A-001'), 'recall');
select update_ticket((select id from tickets where code = 'A-001'), 'start');
select expect_error('select update_ticket((select id from tickets where code = ''A-001''), ''skip'')',
                    'tiket yang sedang dilayani tidak dapat dilewati');
select update_ticket((select id from tickets where code = 'A-001'), 'finish');
select update_ticket((select id from tickets where code = 'A-002'), 'skip');
select ok((select count(*) from report_tickets(today_wib(), today_wib())) = 5, 'laporan staf');

-- Pembatalan
set test.uid = '00000000-0000-0000-0000-000000000003';
select cancel_ticket((select id from tickets));
select ok((select status from tickets) = 'cancelled', 'mahasiswa membatalkan tiket');

-- Taut Telegram
set test.uid = '00000000-0000-0000-0000-000000000005';
select create_telegram_link_token() as tok \gset
set role service_role;
select ok(link_telegram(:'tok', 555), 'token Telegram valid');
select ok(not link_telegram(:'tok', 556), 'token Telegram sekali pakai');

-- Outbox
reset role;
select ok((select count(*) from notifications where event = 'created') = 5, '5 notifikasi "created"');
select ok((select count(*) from notifications n join tickets t on t.id = n.ticket_id
           where t.code = 'A-001' and event = 'called') = 2, 'panggil ulang menghasilkan pesan baru');
select ok(not exists (select 1 from notifications n join tickets t on t.id = n.ticket_id
           where event = 'near' group by t.id having count(*) > 1), '"near" maksimal sekali per tiket');
select ok(exists (select 1 from notifications n join tickets t on t.id = n.ticket_id
           where t.code = 'A-004' and event = 'near'), 'A-004 diberi tahu giliran sudah dekat');
set role service_role;
create temp table c as select * from claim_notifications(100);
select ok((select count(*) from c) > 0, 'dispatcher mengklaim pesan');
select ok((select count(*) from claim_notifications(100)) = 0, 'pesan tidak diklaim dua kali');

set role anon;
select ok((select count(*) from public_board()) = 4, 'papan publik dapat dibaca tanpa masuk');
select expect_error('select take_ticket(1)', 'anon tidak dapat mengambil nomor');
select expect_error('select * from tickets', 'anon tidak dapat membaca tiket');
reset role;
