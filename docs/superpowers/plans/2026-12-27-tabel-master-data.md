# Tabel Master Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halaman Barang, Kategori, Kelas, dan Siswa tampil sebagai tabel, dengan tambah/ubah lewat popup.

**Architecture:** Popup dibuka lewat parameter URL (`?tambah=1`, `?ubah=<kunci>`) dan dirender server. Server action sudah mengalihkan ke alamat tanpa parameter itu, sehingga popup tertutup sendiri setelah simpan, sukses maupun gagal.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, elemen `<dialog>` bawaan. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-27-tabel-master-data-design.md`

## Global Constraints

- Aturan data, server action (`src/app/actions.ts`), dan skema tidak berubah.
- Tidak ada pengurutan atau paginasi baru.
- Teks antarmuka berbahasa Indonesia.
- Hapus dan Nonaktifkan tetap minta konfirmasi (`ConfirmButton`).
- Setiap halaman tetap memanggil `requireRole("admin")`.
- Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis kode (AGENTS.md).
- **Jangan commit kode.** Halaman-halaman ini bagian dari perubahan yang belum di-commit di branch; commit akan mencampurnya.
- Tidak ada uji komponen di proyek ini dan tidak ditambah; buktinya typecheck, test, build, dan cek di browser.

## Review Focus

- `?ubah=` berisi kunci ngawur atau data yang sudah dihapus: tabel tampil biasa, tanpa popup dan tanpa error.
- Menutup popup dengan Esc lalu klik Ubah pada baris yang sama: popup terbuka lagi.
- Ubah di Siswa saat sedang mencari: menutup popup tetap menampilkan hasil pencarian.
- Nama kelas berisi spasi atau `&`: tautan Ubah membuka kelas yang benar.
- Form Barang dengan foto di layar HP: isi popup bisa digulir sampai tombol Simpan.

---

### Task 1: Komponen Modal + Kategori

**Files:**
- Create: `src/components/modal.tsx`
- Modify: `src/app/admin/kategori/page.tsx`
- Modify: `src/app/globals.css` (kelas `.modal` di `@layer components`)

**Interfaces:**
- Produces: `Modal({ title, closeHref, children }: { title: string; closeHref: string; children: React.ReactNode })`, client component.

- [ ] **Step 1:** Buat `Modal`: `<dialog>` yang memanggil `showModal()` saat dipasang (hanya bila belum `open`), berjudul `title`, punya tombol "Tutup". `onClose` (tombol maupun Esc) menjalankan `router.replace(closeHref, { scroll: false })`.
- [ ] **Step 2:** `.modal`: di tengah layar (`m-auto`), lebar `min(42rem, 100% - 2rem)`, `max-height: 90dvh` dengan `overflow-y: auto`, latar belakang gelap transparan.
- [ ] **Step 3:** Kategori: `PageHeader` dengan `actions` berupa `Link` "Tambah kategori" ke `?tambah=1`. `Table` berkolom Nama, Jumlah barang, Aksi (link "Ubah" ke `?ubah=<id>`, form `deleteCategory` dengan `ConfirmButton`). Popup berisi form `saveCategory` (`id` tersembunyi, `name` wajib, maks 40). `EmptyState` "Belum ada kategori" bila kosong. Semua link popup `scroll={false}`.
- [ ] **Step 4:** Run `npm run typecheck`. Expected: tanpa error.

### Task 2: Kelas

**Files:**
- Modify: `src/app/admin/kelas/page.tsx`

**Interfaces:**
- Consumes: `Modal` dari Task 1.

- [ ] **Step 1:** Pola sama dengan Kategori. Kolom Nama, Jumlah murid, Aksi. Kunci `?ubah=` adalah nama kelas, dibungkus `encodeURIComponent`. Form `saveClass` memakai `current` tersembunyi dan `name` (maks 10, placeholder "cth. 5A"); hapus mengirim `current` ke `deleteClass`.
- [ ] **Step 2:** Run `npm run typecheck`. Expected: tanpa error.

### Task 3: Barang

**Files:**
- Modify: `src/app/admin/barang/page.tsx`

**Interfaces:**
- Consumes: `Modal` dari Task 1.

- [ ] **Step 1:** Kolom Foto (`/api/items/<id>/photo?v=<photoPath>`, ukuran `size-10`, atau kotak "–"), Kode, Nama, Kategori, Stok, Status (`badge-returned` "Tampil" / `badge-muted` "Disembunyikan"), Aksi. Query `item` menyertakan `category`.
- [ ] **Step 2:** `ItemForm` yang ada dipindah ke dalam `Modal`: buang bingkai kartu dan tombol Hapus, tombol submit "Simpan"/"Tambah". Field dan `PhotoInput` tetap. Hapus pindah ke kolom Aksi.
- [ ] **Step 3:** Run `npm run typecheck`. Expected: tanpa error.

### Task 4: Siswa

**Files:**
- Modify: `src/app/admin/siswa/page.tsx`

**Interfaces:**
- Consumes: `Modal` dari Task 1.

- [ ] **Step 1:** Ganti `StudentCard` dengan tabel: Nama, NISN, Kelas, Email, Status (`badge-waiting` "Belum disetujui" / `badge-returned` "Aktif"), Aksi. Urutan, `take: 100`, pencarian, dan catatan "100 pertama" tetap.
- [ ] **Step 2:** Aksi: belum disetujui "Setujui" (`approveStudent`) dan "Tolak" (`deleteStudent`); aktif "Ubah", "Nonaktifkan" (`deactivateStudent`), "Hapus" (`deleteStudent`). Pesan konfirmasi sama seperti sekarang.
- [ ] **Step 3:** "Tambah murid" menjadi link ke popup berisi form `createStudent`. Popup "Ubah" berisi form `updateStudent` lalu form `resetPassword`. Data popup diambil dengan query sendiri (`id` dan `role: "siswa"`). Link Ubah/Tambah dan `closeHref` mempertahankan `q` (pakai `URLSearchParams`).
- [ ] **Step 4:** Run `npm run typecheck`. Expected: tanpa error.

### Task 5: Verifikasi

- [ ] **Step 1:** Run `npm test && npm run build`. Expected: semua test lulus, build berhasil.
- [ ] **Step 2:** Jalankan `npm run dev`, login admin, di keempat halaman coba tambah, ubah, hapus, lalu kelima butir Review Focus. Hanya hapus data uji yang dibuat sendiri. Bila tidak bisa login atau tidak ada database uji, laporkan bahwa langkah ini belum dilakukan.
