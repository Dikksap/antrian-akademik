# Sistem Informasi Manajemen Antrian Layanan Akademik

Next.js (App Router) + Prisma + Better Auth di atas PostgreSQL (Supabase hanya sebagai tempat
database), dengan notifikasi WhatsApp dan Telegram.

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
Data antrian di `/display`, `/dashboard`, dan `/petugas` dimuat di browser (client-side) lewat
`/api/queue/*`, diperbarui dengan polling 5 detik selama tab terlihat.

## Menjalankan
1. Buat proyek di Supabase (atau PostgreSQL lain).
2. Salin `.env.example` menjadi `.env.local` dan isi.
3. `npm install`, lalu `npm run db:migrate && npm run db:seed` (tabel dibuat di skema `antrian`).
4. `npm run dev`
5. Daftar satu akun, lalu jadikan admin lewat SQL Editor:
   ```sql
   update antrian."user" set role = 'admin' where email = 'email-anda@contoh.id';
   ```

**Keamanan:** jangan tambahkan skema `antrian` ke *Exposed schemas* di Supabase (Data API). Tabel di
dalamnya memuat hash kata sandi dan data pribadi, dan tidak memakai RLS. Hak akses diperiksa di
aplikasi (`requireRole` dan `src/lib/queue/`).

## Memindahkan akun dari Supabase Auth
Sekali saja, bila sebelumnya aplikasi memakai Supabase Auth. Kata sandi lama tetap berlaku; tiket
lama tidak ikut.
```bash
npx tsx scripts/migrate-supabase-users.ts          # tampilkan rencana
npx tsx scripts/migrate-supabase-users.ts --apply  # tulis
```

## Mengubah skema database
Ubah `prisma/schema.prisma`, lalu `npx prisma migrate dev --name nama-perubahan` terhadap database
pengembangan (bukan produksi). Indeks unik parsial dan batasan `CHECK` ditulis manual di migrasi awal.

## Deploy ke Vercel
1. Unggah folder ini ke repositori GitHub, lalu impor di Vercel.
2. Isi semua variabel dari `.env.example` di Settings > Environment Variables.
   `NEXT_PUBLIC_APP_URL` dan `BETTER_AUTH_URL` = alamat produksi.
3. Jalankan migrasi ke database produksi dari komputer Anda: `npm run db:migrate && npm run db:seed`.
4. **Telegram:** isi `.env.local` dengan token, webhook secret, dan URL produksi, lalu
   `npm run telegram:webhook`.
5. **Percobaan ulang:** jalankan `supabase/optional_pg_cron.sql`. Vercel Hobby hanya mengizinkan
   cron harian, sehingga penjadwalan per menit dilakukan dari Supabase. Tanpa ini, pesan yang gagal
   baru dicoba lagi saat ada aktivitas antrian berikutnya.

## Memilih penyedia WhatsApp
- **console**: hanya menulis log (pengembangan).
- **fonnte**: gateway pihak ketiga, praktis (pindai QR), tetapi bukan API resmi Meta; nomor berisiko
  diblokir. Gunakan nomor khusus.
- **meta**: Cloud API resmi. Perlu akun bisnis dan template kategori *utility* yang disetujui, dengan
  satu variabel, misalnya: `Informasi antrian UMPRI: {{1}} Terima kasih.`

## Pengujian
```bash
npm test          # logika: nomor telepon, pesan, respons penyedia, statistik, CSV
npm run test:db   # migrasi, hak akses, alur antrian, konkurensi; butuh Docker
npm run typecheck
npm run build
```

## Batasan yang diketahui
- Estimasi waktu bersifat heuristik: (antrian di depan + sedang dilayani) × rata-rata durasi
  layanan ÷ jumlah loket yang sedang melayani layanan itu. Akurasinya belum divalidasi.
- Belum ada konfirmasi email maupun reset kata sandi mandiri.
- Belum ada pembatasan percobaan masuk/daftar (*rate limit*). Pembatas bawaan Better Auth tidak
  berlaku untuk server action.
- Status "terkirim" berarti pesan diterima penyedia, belum tentu dibaca atau sampai di ponsel.
- Dalam kasus jarang (server mati di antara pengiriman dan pencatatan status), pesan bisa terkirim dua kali.
