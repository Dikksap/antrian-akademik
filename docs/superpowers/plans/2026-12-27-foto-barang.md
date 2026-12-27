# Foto Barang Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin mengunggah satu foto per barang di Master data > Barang; murid melihatnya di katalog.

**Architecture:** File JPEG disimpan di bucket Supabase Storage `barang`; `items.photo_path` menyimpan nama objeknya. Hanya server yang mengakses bucket (REST lewat `fetch`, tanpa SDK), dan `GET /api/items/[id]/photo` meneruskan fotonya, jadi bucket boleh privat maupun publik.

**Tech Stack:** Next.js 16 (App Router), Prisma 7, PostgreSQL, Vitest.

**Spec:** docs/superpowers/specs/2026-12-27-foto-barang-design.md

## Global Constraints
- Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis kode (AGENTS.md).
- Env server: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` (tidak pernah dikirim ke klien); tambahkan ke `.env.example`, README, dan Vercel.
- Tanpa dependensi baru. Teks antarmuka dalam bahasa Indonesia.
- Sisi terpanjang foto 800 px, keluaran JPEG; server menolak di atas 500 KB (di bawah batas 1 MB Server Action, jadi `next.config.ts` tidak diubah).
- Working tree berisi banyak perubahan belum di-commit: jangan commit; biarkan pemilik yang memutuskan.

## Review Focus
- Berkas bukan gambar atau tak terbaca browser (mis. HEIC): pilihan dibatalkan dengan pesan, foto lama utuh.
- Simpan tanpa memilih foto: foto lama tidak hilang.
- Pilih foto baru sekaligus centang "Hapus foto": foto baru yang dipakai.
- Setelah Tambah berhasil: pratinjau form "barang baru" kosong lagi.
- Foto diganti: katalog langsung menampilkan yang baru, bukan dari cache.

---

### Task 1: Penyimpanan foto

**Files:**
- Modify: `prisma/schema.prisma`, `src/lib/loans/admin.ts`, `src/lib/loans/loans.ts`, `.env.example`
- Create: `src/lib/storage.ts`, `prisma/migrations/20261229000000_foto_barang/migration.sql`
- Test: `tests/integration/loans.test.ts`

**Interfaces:**
- Produces: `Item.photoPath String?` (`items.photo_path`).
- Produces (`src/lib/storage.ts`): `uploadPhoto(path: string, data: Uint8Array<ArrayBuffer>): Promise<void>`, `downloadPhoto(path: string): Promise<Response>`, `removePhoto(path: string): Promise<void>`. Gagal atau env kosong → `AppError("Penyimpanan foto gagal. Periksa pengaturan Supabase")`; header `apikey` dan `Authorization: Bearer`.
- Produces: `saveItem(adminId: string, id: number, data: ItemInput, photo?: Uint8Array<ArrayBuffer> | null): Promise<void>` (`undefined` = biarkan, `null` = hapus, byte = ganti).
- Produces: `CatalogItem.photoPath: string | null`.

- [ ] **Step 1: Tulis tes yang gagal** (penyimpanan dipalsukan; tes tidak menyentuh Supabase)

```ts
vi.mock("../../src/lib/storage", () => ({ uploadPhoto: vi.fn(), downloadPhoto: vi.fn(), removePhoto: vi.fn() }));

describe("foto barang", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]);
  const input = { code: "PRJ", name: "Proyektor", description: "", stock: 1, loanDays: 3, isActive: true };
  const save = (photo?: Uint8Array<ArrayBuffer> | null) =>
    admin.saveItem("admin", item, { ...input, categoryId: alat }, photo);
  const path = async () => (await db.item.findUniqueOrThrow({ where: { id: item } })).photoPath;
  beforeEach(() => vi.resetAllMocks());

  it("disimpan, dipertahankan, diganti, dihapus", async () => {
    await save(jpeg);
    const first = await path();
    expect(storage.uploadPhoto).toHaveBeenCalledWith(first, jpeg);
    await save();
    expect(await path()).toBe(first);
    await save(jpeg);
    expect(await path()).not.toBe(first);
    expect(storage.removePhoto).toHaveBeenLastCalledWith(first);
    await save(null);
    expect(await path()).toBeNull();
  });
  it("unggah gagal: data barang tidak berubah", async () => {
    vi.mocked(storage.uploadPhoto).mockRejectedValueOnce(new AppError("gagal"));
    await denied(save(jpeg), "gagal");
    expect(await path()).toBeNull();
  });
  it("database gagal: unggahan baru dibuang", async () => {
    await db.item.create({ data: { code: "LAIN", name: "Lain", categoryId: alat } });
    await expect(admin.saveItem("admin", item, { ...input, code: "LAIN", categoryId: alat }, jpeg)).rejects.toThrow();
    expect(storage.removePhoto).toHaveBeenCalledWith(vi.mocked(storage.uploadPhoto).mock.calls[0][0]);
  });
  it("hapus barang ikut menghapus foto", async () => {
    await save(jpeg);
    const first = await path();
    await admin.deleteItem("admin", item);
    expect(storage.removePhoto).toHaveBeenCalledWith(first);
  });
  it("menolak bukan JPEG, terlalu besar, dan bukan admin", async () => {
    await denied(save(new Uint8Array([1, 2, 3])), "Foto harus berupa gambar JPEG");
    const big = new Uint8Array(500 * 1024 + 1);
    big.set(jpeg);
    await denied(save(big), "Ukuran foto terlalu besar");
    await expect(admin.saveItem("s1", item, { ...input, categoryId: alat }, jpeg)).rejects.toThrow();
    expect(storage.uploadPhoto).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2:** `npm run test:db` → FAIL di "foto barang".
- [ ] **Step 3:** Tambah kolom dan migrasi; validasi, lalu unggah ke nama baru `<uuid>.jpg` sebelum transaksi; bila transaksi gagal buang unggahan; foto lama dibuang setelah commit, kegagalan membuang hanya dicatat di log.
- [ ] **Step 4:** `npm run test:db` → semua PASS.

### Task 2: Unggah, sajikan, tampilkan

**Files:**
- Create: `src/app/api/items/[id]/photo/route.ts`, `src/components/photo-input.tsx`
- Modify: `src/app/actions.ts`, `src/app/admin/barang/page.tsx`, `src/components/catalog.tsx`, `README.md`

**Interfaces:**
- Consumes: `saveItem(..., photo)`, `downloadPhoto`, `photoPath`.
- Produces: `GET /api/items/:id/photo?v=<photoPath>`; `<PhotoInput itemId?: number, path: string | null />` mengirim field `photo` (File) dan `remove_photo` (checkbox).

- [ ] **Step 1:** Rute: tanpa sesi 401; siswa belum disetujui 403 (sama seperti `/api/loans/catalog`); id bukan angka atau tanpa foto 404; selain itu `image/jpeg` dengan `Cache-Control: private, max-age=31536000, immutable` dan `X-Content-Type-Options: nosniff`.
- [ ] **Step 2:** `actions.saveItem`: `photo.size > 0` → byte; selain itu `remove_photo === "on"` → `null`; selain itu `undefined`.
- [ ] **Step 3:** `PhotoInput` (client): pratinjau; `accept="image/*"`; saat dipilih, gambar ke canvas berlatar putih (maks 800 px), `toBlob("image/jpeg", 0.8)`, ganti `input.files` lewat `DataTransfer`; gagal dibaca → kosongkan input, tampilkan "Gambar tidak bisa dibaca. Pakai JPG atau PNG."; bersihkan pratinjau pada event `reset` form. Centang "Hapus foto" hanya bila `path` ada. Pasang di `ItemForm` (query halaman sudah memuat `photoPath`).
- [ ] **Step 4:** `ItemCard`: `<img loading="lazy" alt={item.name}>` rasio 4:3 `object-contain` di atas nama; tanpa foto, kotak abu-abu berukuran sama bertulisan "Belum ada foto". Tambah satu kalimat di README bahwa perlu `npm run db:migrate`.
- [ ] **Step 5:** (unggah sungguhan butuh kunci rahasia yang valid) `npm run typecheck && npm test && npm run build` → sukses. Lalu jalankan aplikasi pada database Docker sementara dan cek di browser seluruh butir Review Focus, plus rute foto tanpa login → 401.
