# Sistem Informasi Manajemen Antrian Layanan Akademik

Next.js (App Router) + Supabase, dengan notifikasi WhatsApp dan Telegram.

## Fitur
| Peran | Halaman | Fungsi |
|---|---|---|
| Publik | `/display` | Layar antrian tanpa data pribadi |
| Mahasiswa | `/daftar`, `/dashboard`, `/pengaturan` | Ambil/batalkan nomor, posisi dan estimasi langsung, atur notifikasi |
| Petugas | `/petugas`, `/admin/laporan` | Panggil (FIFO per layanan), panggil ulang (maks. 3), layani, lewati, laporan + CSV |
| Admin | `/admin` | Layanan, loket, jam layanan, ambang "sudah dekat", peran, log notifikasi |

Notifikasi dikirim saat: nomor diambil, giliran mendekat, dipanggil, dilewati, dan selesai.

## Alur notifikasi
Perubahan antrian dan pencatatan pesan (tabel `notifications`) terjadi dalam satu transaksi
(pola *outbox*). Setelah respons dikirim, server memproses pesan tersebut. Kegagalan sementara
dicoba ulang maksimal 3 kali; pesan berumur lebih dari 30 menit tidak dikirim.
Pembaruan layar memakai Supabase Realtime (tabel `board_signal`) dengan polling 30 detik sebagai cadangan.

## Menjalankan
1. Buat proyek di Supabase, lalu jalankan `supabase/migrations/0001_init.sql` di SQL Editor.
2. Salin `.env.example` menjadi `.env.local` dan isi.
3. `npm install && npm run dev`
4. Di Supabase > Authentication > URL Configuration, isi Site URL dan Redirect URL
   `http://localhost:3000/auth/callback`.
5. Daftar satu akun, lalu jadikan admin lewat SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email-anda@contoh.id');
   ```

## Deploy ke Vercel
1. Unggah folder ini ke repositori GitHub, lalu impor di Vercel.
2. Isi semua variabel dari `.env.example` di Settings > Environment Variables.
   `NEXT_PUBLIC_APP_URL` = alamat produksi.
3. Tambahkan alamat produksi `/auth/callback` pada Redirect URL Supabase.
4. **Telegram:** isi `.env.local` dengan token, webhook secret, dan URL produksi, lalu
   `npm run telegram:webhook`.
5. **Percobaan ulang:** jalankan `supabase/optional_pg_cron.sql`. Vercel Hobby hanya mengizinkan
   cron harian, sehingga penjadwalan per menit dilakukan dari Supabase. Tanpa ini, pesan yang gagal
   baru dicoba lagi saat ada aktivitas antrian berikutnya.

Konfirmasi email bawaan Supabase sangat dibatasi kuotanya. Untuk uji coba dengan banyak
mahasiswa, pasang SMTP sendiri atau nonaktifkan konfirmasi email.

## Memilih penyedia WhatsApp
- **console**: hanya menulis log (pengembangan).
- **fonnte**: gateway pihak ketiga, praktis (pindai QR), tetapi bukan API resmi Meta; nomor berisiko
  diblokir. Gunakan nomor khusus.
- **meta**: Cloud API resmi. Perlu akun bisnis dan template kategori *utility* yang disetujui, dengan
  satu variabel, misalnya: `Informasi antrian UMPRI: {{1}} Terima kasih.`

## Pengujian
```bash
npm test          # logika: nomor telepon, pesan, respons penyedia, statistik, CSV
npm run test:db   # migrasi, hak akses (RLS), alur antrian, konkurensi; butuh PostgreSQL lokal
npm run typecheck
npm run build
```

## Batasan yang diketahui
- Estimasi waktu bersifat heuristik: (antrian di depan + sedang dilayani) × rata-rata durasi
  layanan ÷ jumlah loket yang sedang melayani layanan itu. Akurasinya belum divalidasi.
- Belum ada reset kata sandi mandiri dan pembatasan laju (*rate limit*) di tingkat aplikasi.
- Status "terkirim" berarti pesan diterima penyedia, belum tentu dibaca atau sampai di ponsel.
- Dalam kasus jarang (server mati di antara pengiriman dan pencatatan status), pesan bisa terkirim dua kali.
