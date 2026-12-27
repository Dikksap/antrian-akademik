# Foto barang di katalog

**Tujuan:** murid mudah mengenali barang yang mau dipinjam (perkiraan, belum dibantah).

**Lingkup:** satu foto per barang, boleh kosong. Admin mengelolanya di Master data > Barang; murid melihatnya di katalog.
**Bukan lingkup:** banyak foto per barang, potong/edit foto.

## Pendekatan
1. Byte di database: tanpa kunci tambahan, tetapi database membesar.
2. **Supabase Storage (dipilih):** bucket `barang` sudah dibuat; database hanya menyimpan path. Perlu kunci rahasia di server.
3. Tempel link: tidak bisa unggah dari HP, link bisa mati.

## Perilaku
- Form barang: pratinjau, pilih foto, centang hapus foto. Tersimpan saat Tambah/Simpan.
- Foto diperkecil di browser (sisi terpanjang ±800 px) sebelum diunggah.
- Katalog: foto di atas nama barang; tanpa foto tampil kotak pengganti.

## Diserahkan ke pembuat
Skema kolom, rute penyajian, cache, validasi tipe dan ukuran di server.
