# Foto barang di katalog

**Tujuan:** murid mudah mengenali barang yang mau dipinjam (perkiraan, belum dibantah).

**Lingkup:** satu foto per barang, boleh kosong. Admin mengelolanya di Master data > Barang; murid melihatnya di katalog.
**Bukan lingkup:** banyak foto per barang, potong/edit foto.

## Pendekatan
1. **Di database yang ada (dipilih):** tanpa layanan/kunci tambahan; memakan kuota database, kecil bila dikompres.
2. Supabase Storage: cocok untuk ribuan foto; perlu bucket dan kunci rahasia.
3. Tempel link: paling sederhana; tidak bisa unggah dari HP, link bisa mati.
(Folder aplikasi tidak dipakai karena tidak persisten di Vercel.)

## Perilaku
- Form barang: pratinjau, pilih foto, centang hapus foto. Tersimpan saat Tambah/Simpan.
- Foto diperkecil di browser (sisi terpanjang ±800 px) sebelum diunggah.
- Katalog: foto di atas nama barang; tanpa foto tampil kotak pengganti.

## Diserahkan ke pembuat
Skema tabel, rute penyajian, cache, validasi tipe dan ukuran di server.
