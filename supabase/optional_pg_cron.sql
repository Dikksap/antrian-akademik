-- OPSIONAL: percobaan ulang notifikasi tiap menit lewat Supabase (pg_cron + pg_net).
-- Diperlukan karena Vercel paket Hobby hanya mengizinkan cron sekali sehari.
-- Ganti URL dan CRON_SECRET sebelum dijalankan.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'kirim-notifikasi-antrian',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://NAMA-APLIKASI.vercel.app/api/notifications/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer GANTI_DENGAN_CRON_SECRET')
  );
  $$
);
-- Menghentikan: select cron.unschedule('kirim-notifikasi-antrian');
