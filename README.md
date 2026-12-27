# Peminjaman Buku & Alat — Perpustakaan SDN 02 Sukaagung Barat

Next.js (App Router) + Prisma + Better Auth di atas PostgreSQL (Supabase hanya sebagai tempat
database), dengan pengingat lewat WhatsApp dan Telegram.

## Fitur
| Peran | Halaman | Fungsi |
|---|---|---|
| Siswa | `/daftar`, `/dashboard`, `/pengaturan` | Katalog, pinjam atau ikut antri, status sudah/belum dikembalikan |
| Admin | `/admin/...` (sidebar) | Ringkasan, peminjaman, master data (barang, kategori, kelas, siswa), laporan + CSV, log notifikasi, akun |

Akun yang mendaftar sendiri harus **disetujui admin** di `/admin/siswa` sebelum bisa melihat katalog.
Barang atau murid yang punya riwayat pinjam tidak bisa dihapus; sembunyikan atau nonaktifkan.

## Aturan peminjaman
- Ada stok: status **Siap diambil**. Stok habis: **Antri** sesuai urutan.
- Jatah yang tidak diambil sampai akhir hari berikutnya dibatalkan.
- Tanggal kembali = hari diserahkan + lama pinjam barang (admin dapat menggantinya).
- Satu murid hanya boleh punya satu pinjaman/antrian aktif per barang.
- Katalog (hanya untuk yang sudah masuk) menampilkan nama dan kelas peminjam.

## Notifikasi dan pengingat
Dikirim saat: masuk antrian, siap diambil, diserahkan, sehari sebelum batas, hari batas, terlambat
(tiap hari), dikembalikan, dan jatah dibatalkan. Pesan dicatat di tabel `notifications` dalam
transaksi yang sama dengan perubahannya (pola *outbox*), dicoba maksimal 3 kali, dan tidak dikirim
bila berumur lebih dari 12 jam.

Pengingat harian dibuat oleh `/api/reminders`, dijalankan Vercel Cron pukul 07.00 WIB
(`vercel.json`). Di luar Vercel, panggil sendiri sekali sehari:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://alamat-aplikasi/api/reminders
```

## Menjalankan
1. Buat proyek di Supabase (atau PostgreSQL lain).
2. Salin `.env.example` menjadi `.env.local` dan isi.
3. `npm install`, lalu `npm run db:migrate && npm run db:seed` (tabel dibuat di skema `antrian`).
   Pakai database baru. Bila dijalankan pada database antrian lama, migrasi **menghapus** tiket,
   layanan, loket, dan log notifikasi lama.
4. `npm run dev`
5. Admin pertama: daftar satu akun, lalu jalankan di SQL Editor:
   ```sql
   update antrian."user" set role = 'admin', approved = true where email = 'email-anda@contoh.id';
   ```

**Keamanan:** jangan tambahkan skema `antrian` ke *Exposed schemas* di Supabase (Data API). Tabel di
dalamnya memuat hash kata sandi dan data pribadi, dan tidak memakai RLS. Hak akses diperiksa di
aplikasi (`requireRole` dan `src/lib/loans/`).

## Mengubah skema database
Ubah `prisma/schema.prisma`, lalu `npx prisma migrate dev --name nama-perubahan` terhadap database
pengembangan (bukan produksi). Indeks unik parsial dan batasan `CHECK` ditulis manual di migrasi awal.

## Foto barang
Foto disimpan di Supabase Storage. Buat bucket bernama `barang`, lalu isi `NEXT_PUBLIC_SUPABASE_URL`
dan `SUPABASE_SECRET_KEY` (juga di Environment Variables Vercel). Setelah memperbarui kode, jalankan
`npm run db:migrate`.

## Deploy ke Vercel
1. Unggah folder ini ke repositori GitHub, lalu impor di Vercel.
2. Isi semua variabel dari `.env.example` di Settings > Environment Variables.
   `NEXT_PUBLIC_APP_URL` dan `BETTER_AUTH_URL` = alamat produksi.
3. Jalankan migrasi ke database produksi dari komputer Anda: `npm run db:migrate && npm run db:seed`.
4. **Telegram:** isi `.env.local` dengan token, webhook secret, dan URL produksi, lalu
   `npm run telegram:webhook`.
5. **Percobaan ulang:** jalankan `supabase/optional_pg_cron.sql`. Vercel Hobby hanya mengizinkan
   cron harian, sehingga penjadwalan per menit dilakukan dari Supabase. Tanpa ini, pesan yang gagal
   baru dicoba lagi saat ada aktivitas peminjaman berikutnya.

## Memilih penyedia WhatsApp
- **console**: hanya menulis log (pengembangan).
- **fonnte**: gateway pihak ketiga, praktis (pindai QR), tetapi bukan API resmi Meta; nomor berisiko
  diblokir. Gunakan nomor khusus.
- **meta**: Cloud API resmi. Perlu akun bisnis dan template kategori *utility* yang disetujui, dengan
  satu variabel, misalnya: `Informasi perpustakaan: {{1}} Terima kasih.`

## Pengujian
```bash
npm test          # logika: nomor telepon, pesan, respons penyedia, CSV
npm run test:db   # migrasi, hak akses, alur pinjam, pengingat, konkurensi; butuh Docker
npm run typecheck
npm run build
```

## Batasan yang diketahui
- Belum ada konfirmasi email maupun reset kata sandi mandiri.
- Belum ada pembatasan percobaan masuk/daftar (*rate limit*). Pembatas bawaan Better Auth tidak
  berlaku untuk server action.
- Siapa pun dapat mendaftar; admin perlu memeriksa identitas sebelum menyetujui.
- Status "terkirim" berarti pesan diterima penyedia, belum tentu dibaca atau sampai di ponsel.
- Dalam kasus jarang (server mati di antara pengiriman dan pencatatan status), pesan bisa terkirim dua kali.
