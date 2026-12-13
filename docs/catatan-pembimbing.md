# Catatan Pembimbingan: Kesesuaian Proposal dan Sistem

## 1. Bagian proposal yang perlu direvisi

| No | Temuan | Saran |
|---|---|---|
| 1 | Kanal WhatsApp dan Telegram belum disebut dalam batasan masalah. | Sebutkan keduanya beserta penyedia yang dipakai. |
| 2 | Lima penelitian terdahulu (Germecca dkk.; Murodi & Wahyuddin; Arnoldus & Suprihadi; Naufal dkk.; Handayani dkk.) tidak tercantum di Daftar Pustaka. | Lengkapi setelah sumber aslinya diperiksa. |
| 3 | Beberapa entri Daftar Pustaka (mis. SWEBOK, ISO/IEC 25010) tidak tampak disitasi dalam teks. | Sitasi di teks atau hapus. |
| 4 | Pernyataan bahwa notifikasi real-time "terbukti" meningkatkan kepuasan (subbab 2.5) tanpa sitasi. | Tambahkan rujukan atau lunakkan klaimnya. |
| 5 | ISO/IEC 25010:2011 telah digantikan edisi 2023. | Gunakan edisi 2023, atau jelaskan alasan memakai edisi 2011. |
| 6 | Bab III terpotong; teknik pengujian dan analisis data belum ada meskipun tercantum di Daftar Isi. | Susun subbab tersebut (lihat butir 2 di bawah). |
| 7 | Judul memakai "implementasi", batasan masalah memakai "pengembangan dan implementasi". | Samakan istilahnya. |

## 2. Rumusan masalah ketiga belum dapat dijawab oleh metode saat ini

Kata "pengaruh" menuntut pembandingan. Data dari sistem baru saja tidak cukup.

- **Data awal (manual):** catat jam datang, jam dipanggil, dan jam selesai melalui observasi,
  *sebelum* sistem diterapkan.
- **Data sesudah:** unduh CSV dari menu Laporan (`wait_minutes`, `service_minutes`).
- **Definisi operasional:** pada sistem daring, waktu tunggu dihitung sejak nomor diambil, yang
  dapat terjadi sebelum mahasiswa hadir. Angka ini tidak setara dengan waktu tunggu di lokasi pada
  sistem manual. Untuk pembandingan yang adil, catat juga jam kedatangan fisik.
- **Analisis:** waktu tunggu umumnya tidak berdistribusi normal. Periksa normalitas; bila tidak
  normal, gunakan uji Mann-Whitney U untuk dua sampel independen.
- **Variabel pengganggu:** bandingkan periode dengan beban setara (mis. sama-sama masa KRS).
- **Kualitas sistem:** pengujian *black-box* untuk fungsi dan *System Usability Scale* untuk
  kebergunaan.

## 3. Landasan teori yang dapat ditambahkan

| Konsep | Kaitan dengan sistem | Rujukan |
|---|---|---|
| Teori antrian, disiplin FIFO | Urutan pemanggilan per layanan | Gross dkk., *Fundamentals of Queueing Theory* (Wiley)* |
| Hukum Little (L = λW) | Hubungan panjang antrian, laju kedatangan, dan waktu dalam sistem | Little (1961), *Operations Research*, 9(3), 383–387 |
| Model kesuksesan sistem informasi | Kerangka evaluasi kualitas dan manfaat | DeLone & McLean (2003), *JMIS*, 19(4), 9–30 |
| System Usability Scale | Instrumen kebergunaan | Brooke (1996)* |

Keberadaan artikel Little serta DeLone & McLean sudah dicek melalui pencarian web; entri bertanda *
belum dicek. **Periksa kembali semua rujukan pada sumber aslinya dan baca isinya sebelum disitasi.**

Estimasi waktu pada aplikasi adalah heuristik sederhana, **bukan** penerapan Hukum Little. Jangan
menuliskannya demikian di skripsi.

## 4. Pertanyaan untuk menguji kesiapan sidang

1. Apa yang terjadi bila dua petugas menekan "Panggil berikutnya" bersamaan? (lihat `call_next`)
2. Bagaimana nomor antrian dijamin unik? (lihat `take_ticket` dan uji konkurensi)
3. Bila mahasiswa tidak menerima WhatsApp, bagaimana ia tahu gilirannya?
4. Apa ukuran "real-time"? Berapa detik selisih antara `created_at` dan `sent_at`
   pada tabel `notifications`, dan berapa batas yang dianggap dapat diterima?
5. Bagaimana mahasiswa tanpa ponsel pintar atau kuota tetap dilayani?
6. Bagaimana persetujuan dan perlindungan nomor telepon ditangani (UU No. 27 Tahun 2022)?

Pertanyaan nomor 5 menunjukkan celah nyata: aplikasi ini belum menyediakan pengambilan nomor
oleh petugas untuk mahasiswa yang datang langsung.
