# Tabel dan CRUD untuk halaman master data

## Tujuan
Halaman Barang, Kategori, Kelas, dan Siswa lebih mudah dipakai admin: data dipindai lewat tabel,
tambah/ubah lewat popup.

## Bukan tujuan
Aturan data, server action, dan skema tidak berubah. Tidak ada pengurutan atau paginasi baru.

## Pendekatan
1. **Popup di atas tabel (dipilih).** Admin tetap di daftar yang sama.
2. Halaman form terpisah. Lebih lega, tetapi admin bolak-balik dan halamannya bertambah. Ditolak.

## Rancangan
- Kolom: Barang (foto, kode, nama, kategori, stok, status, aksi); Kategori (nama, jumlah barang, aksi);
  Kelas (nama, jumlah murid, aksi); Siswa (nama, NISN, kelas, email, status, aksi).
- Popup tertutup setelah disimpan. Kalau gagal, pesan error muncul di atas tabel dan form diisi ulang.
- Siswa: pendaftar baru punya "Setujui" dan "Tolak"; murid aktif punya "Ubah", "Nonaktifkan", "Hapus".
  Ganti kata sandi ada di popup "Ubah".
- Hapus dan Nonaktifkan tetap minta konfirmasi.
- Pencarian tetap hanya di Siswa. Di layar HP tabel digeser ke samping.

## Diserahkan ke pelaksana
Mekanisme popup dan pembagian komponen.
