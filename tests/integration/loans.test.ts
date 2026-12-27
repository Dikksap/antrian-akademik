import { hash } from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "../../src/lib/auth";
import { db } from "../../src/lib/db";
import * as accounts from "../../src/lib/loans/accounts";
import * as admin from "../../src/lib/loans/admin";
import { AppError, addDays, dateValue, todayWib } from "../../src/lib/loans/common";
import * as loans from "../../src/lib/loans/loans";
import * as master from "../../src/lib/loans/master";
import { claimNotifications } from "../../src/lib/loans/outbox";
import { runReminders } from "../../src/lib/loans/reminders";
import * as storage from "../../src/lib/storage";

vi.mock("../../src/lib/storage", () => ({ uploadPhoto: vi.fn(), downloadPhoto: vi.fn(), removePhoto: vi.fn() }));

let item: number;
let buku: number;
let alat: number;
const students = ["s1", "s2", "s3", "s4"];

const denied = (p: Promise<unknown>, message: string) =>
  expect(p).rejects.toThrow(new AppError(message));
const get = (id: string) => db.loan.findUniqueOrThrow({ where: { id } });
const events = async (userId: string) =>
  (await db.notification.findMany({ where: { userId }, orderBy: { id: "asc" } })).map((n) => n.event);
const day = (offset: number) => addDays(todayWib(), offset);

beforeAll(async () => {
  // Menolak berjalan di database selain milik run.sh: tabel akan dikosongkan.
  if (!process.env.DATABASE_URL?.includes("127.0.0.1")) throw new Error("Jalankan lewat npm run test:db");
});

beforeEach(async () => {
  await db.$executeRawUnsafe(
    `TRUNCATE antrian."user", antrian.items, antrian.loans, antrian.notifications,
     antrian.telegram_link_tokens, antrian.categories, antrian.classes RESTART IDENTITY CASCADE`,
  );
  buku = (await db.category.create({ data: { name: "Buku" } })).id;
  alat = (await db.category.create({ data: { name: "Alat" } })).id;
  await db.class.createMany({ data: [{ name: "5A" }, { name: "6B" }] });
  item = (await db.item.create({ data: { code: "PRJ", name: "Proyektor", categoryId: alat, stock: 1, loanDays: 3 } })).id;
  await db.user.createMany({
    data: [...students, "admin"].map((id, i) => ({
      id,
      name: `User ${id}`,
      email: `${id}@test.id`,
      nisn: `N${i}`,
      kelas: "5A",
      phone: `6281200000${i}`,
      notifyWhatsapp: true,
      role: id === "admin" ? "admin" : "siswa",
      approved: true,
    })),
  });
});

afterAll(() => db.$disconnect());

describe("meminjam", () => {
  it("stok tersedia: siap diambil; stok habis: antri", async () => {
    const a = await loans.requestLoan("s1", item);
    const b = await loans.requestLoan("s2", item);
    expect((await get(a.id)).status).toBe("ready");
    expect((await get(b.id)).status).toBe("waiting");
    expect(await events("s1")).toEqual(["ready"]);
    expect(await events("s2")).toEqual(["queued"]);
  });

  it("menolak pinjaman ganda dan barang tidak aktif", async () => {
    await loans.requestLoan("s1", item);
    await denied(loans.requestLoan("s1", item), "Anda sudah meminjam atau mengantri barang ini");
    await db.item.update({ where: { id: item }, data: { isActive: false } });
    await denied(loans.requestLoan("s2", item), "Barang tidak tersedia");
  });

  it("dua murid berebut unit terakhir: hanya satu yang mendapatkannya", async () => {
    await Promise.all(students.map((s) => loans.requestLoan(s, item)));
    expect(await db.loan.count({ where: { status: "ready" } })).toBe(1);
    expect(await db.loan.count({ where: { status: "waiting" } })).toBe(3);
  });

  it("katalog menampilkan peminjam, tanggal kembali, jumlah antrian, dan posisi saya", async () => {
    const a = await loans.requestLoan("s1", item);
    await loans.handOver("admin", a.id);
    await loans.requestLoan("s2", item);
    await loans.requestLoan("s3", item);
    const [row] = await loans.catalog("s3");
    expect(row).toMatchObject({
      name: "Proyektor", stock: 1, available: 0, queue: 2,
      borrowers: [{ name: "User s1", kelas: "5A", dueDate: day(3), overdue: false }],
      mine: { status: "waiting", position: 2 },
    });
  });
});

describe("batal, serah terima, pengembalian", () => {
  it("batal hanya oleh pemilik, lalu antrian berikutnya naik", async () => {
    const a = await loans.requestLoan("s1", item);
    const b = await loans.requestLoan("s2", item);
    await denied(loans.cancelLoan("s2", a.id), "Pinjaman tidak dapat dibatalkan");
    await loans.cancelLoan("s1", a.id);
    expect((await get(b.id)).status).toBe("ready");
    expect(await events("s2")).toEqual(["queued", "ready"]);
  });

  it("serah terima mengisi tanggal kembali menurut lama pinjam atau pilihan admin", async () => {
    const a = await loans.requestLoan("s1", item);
    await denied(loans.handOver("admin", a.id, day(-1)), "Tanggal kembali tidak valid");
    await denied(loans.handOver("admin", a.id, "besok"), "Tanggal kembali tidak valid");
    const feb31 = `${Number(todayWib().slice(0, 4)) + (todayWib().slice(5) > "02-28" ? 1 : 0)}-02-31`;
    await denied(loans.handOver("admin", a.id, feb31), "Tanggal kembali tidak valid");
    await loans.handOver("admin", a.id);
    expect((await get(a.id)).dueDate).toEqual(dateValue(day(3)));
    await denied(loans.handOver("admin", a.id), "Pinjaman ini tidak sedang menunggu diambil");

    await loans.receiveBack("admin", a.id);
    const b = await loans.requestLoan("s2", item);
    await loans.handOver("admin", b.id, day(10));
    expect((await get(b.id)).dueDate).toEqual(dateValue(day(10)));
  });

  it("pengembalian menaikkan antrian pertama sesuai urutan", async () => {
    const a = await loans.requestLoan("s1", item);
    await loans.handOver("admin", a.id);
    const b = await loans.requestLoan("s2", item);
    const c = await loans.requestLoan("s3", item);
    await loans.receiveBack("admin", a.id);
    expect((await get(a.id)).status).toBe("returned");
    expect((await get(b.id)).status).toBe("ready");
    expect((await get(c.id)).status).toBe("waiting");
    expect(await events("s1")).toEqual(["ready", "borrowed", "returned"]);
    await denied(loans.receiveBack("admin", a.id), "Barang ini tidak sedang dipinjam");
  });

  it("menambah stok menaikkan antrian", async () => {
    await loans.requestLoan("s1", item);
    const b = await loans.requestLoan("s2", item);
    await admin.saveItem("admin", item, {
      code: "PRJ", name: "Proyektor", categoryId: alat, description: "", stock: 2, loanDays: 3, isActive: true,
    });
    expect((await get(b.id)).status).toBe("ready");
  });
});

describe("pengingat", () => {
  const borrow = async (user: string, due: number) => {
    const extra = await db.item.create({ data: { code: `X${user}`, name: `Buku ${user}`, categoryId: buku } });
    const loan = await loans.requestLoan(user, extra.id);
    await loans.handOver("admin", loan.id);
    await db.loan.update({ where: { id: loan.id }, data: { dueDate: dateValue(day(due)) } });
  };

  it("H-1, jatuh tempo, dan terlambat; tidak ganda bila dijalankan ulang", async () => {
    await borrow("s1", 1);
    await borrow("s2", 0);
    await borrow("s3", -2);
    await borrow("s4", 2);
    await runReminders();
    await runReminders();
    expect((await events("s1")).slice(2)).toEqual(["due_soon"]);
    expect((await events("s2")).slice(2)).toEqual(["due_today"]);
    expect((await events("s3")).slice(2)).toEqual(["overdue"]);
    expect((await events("s4")).slice(2)).toEqual([]);
  });

  it("jatah yang tidak diambil sampai akhir hari berikutnya dibatalkan", async () => {
    const a = await loans.requestLoan("s1", item);
    const b = await loans.requestLoan("s2", item);
    const readyOn = (offset: number) =>
      db.loan.update({ where: { id: a.id }, data: { readyAt: new Date(`${day(offset)}T12:00:00+07:00`) } });

    await readyOn(-1);
    await runReminders();
    expect((await get(a.id)).status).toBe("ready");

    await readyOn(-2);
    await runReminders();
    expect((await get(a.id)).status).toBe("cancelled");
    expect((await get(b.id)).status).toBe("ready");
    expect(await events("s1")).toEqual(["ready", "expired"]);
  });
});

describe("hak akses", () => {
  it("siswa tidak bisa melakukan aksi admin", async () => {
    const a = await loans.requestLoan("s1", item);
    await denied(loans.handOver("s1", a.id), "Akses ditolak");
    await denied(loans.receiveBack("s1", a.id), "Akses ditolak");
    await denied(loans.officerBoard("s1"), "Akses ditolak");
    await denied(loans.reportLoans("s1", day(0), day(0)), "Akses ditolak");
    await denied(accounts.setUserRole("s1", "N1", "admin"), "Akses ditolak");
    await denied(accounts.setUserRole("admin", "N1", "petugas"), "Peran tidak valid");
  });

  it("papan admin dan laporan memuat data peminjam", async () => {
    const a = await loans.requestLoan("s1", item);
    await loans.handOver("admin", a.id);
    await loans.requestLoan("s2", item);
    await db.loan.update({ where: { id: a.id }, data: { dueDate: dateValue(day(-2)) } });

    const board = await loans.officerBoard("admin");
    expect(board.borrowed).toMatchObject([{ name: "User s1", nisn: "N0", overdue: true }]);
    expect(board.waiting).toMatchObject([{ name: "User s2" }]);

    const rows = await loans.reportLoans("admin", day(0), day(0));
    expect(rows[0]).toMatchObject({ item_code: "PRJ", borrower: "User s1", status: "borrowed", days_late: 2 });
  });
});

describe("akun dan outbox", () => {
  it("pendaftaran tidak bisa memilih peran; kata sandi bcrypt lama tetap berlaku", async () => {
    const body = { email: "baru@test.id", password: "rahasia123", name: "Baru", nisn: "N99", kelas: "6B" };
    await auth.api.signUpEmail({ body: { ...body } });
    expect(await db.user.findUniqueOrThrow({ where: { email: body.email } })).toMatchObject({
      role: "siswa", nisn: "N99", kelas: "6B", approved: false,
    });

    await db.account.create({
      data: { id: "acc-s1", accountId: "s1", providerId: "credential", userId: "s1", password: await hash("lama12345", 10) },
    });
    await expect(auth.api.signInEmail({ body: { email: "s1@test.id", password: "lama12345" } })).resolves.toBeTruthy();
  });

  it("token Telegram sekali pakai", async () => {
    const token = await accounts.createTelegramLinkToken("s1");
    expect(await accounts.linkTelegram(token, 111)).toBe(true);
    expect(await accounts.linkTelegram(token, 222)).toBe(false);
  });

  it("satu pesan hanya diklaim sekali", async () => {
    await loans.requestLoan("s1", item);
    const [a, b] = await Promise.all([claimNotifications(), claimNotifications()]);
    expect(a.length + b.length).toBe(1);
  });
});

describe("persetujuan akun", () => {
  const pending = () => db.user.update({ where: { id: "s1" }, data: { approved: false } });

  it("akun yang belum disetujui tidak bisa meminjam sampai admin menyetujui", async () => {
    await pending();
    await denied(loans.requestLoan("s1", item), "Akun Anda belum disetujui admin");
    await denied(master.approveStudent("s2", "s1"), "Akses ditolak");
    await master.approveStudent("admin", "s1");
    expect((await loans.requestLoan("s1", item)).status).toBe("ready");
  });

  it("nonaktif membatalkan antrian dan jatahnya, lalu giliran pindah", async () => {
    const a = await loans.requestLoan("s1", item);
    const b = await loans.requestLoan("s2", item);
    await db.session.create({ data: { id: "x", token: "x", userId: "s1", expiresAt: new Date(Date.now() + 60_000) } });
    await master.deactivateStudent("admin", "s1");
    expect((await get(a.id)).status).toBe("cancelled");
    expect((await get(b.id)).status).toBe("ready");
    expect(await db.session.count({ where: { userId: "s1" } })).toBe(0);
    expect((await db.user.findUniqueOrThrow({ where: { id: "s1" } })).approved).toBe(false);
  });
});

describe("master data", () => {
  const student = {
    name: "Murid Baru", email: "Murid@Test.id", nisn: "N50", kelas: "6B", phone: "628999", password: "rahasia123",
  };

  it("hanya admin yang boleh mengubah master data", async () => {
    for (const action of [
      () => master.saveCategory("s1", 0, "Seni"),
      () => master.deleteCategory("s1", buku),
      () => master.saveClass("s1", "", "1A"),
      () => master.deleteClass("s1", "6B"),
      () => master.createStudent("s1", student),
      () => master.updateStudent("s1", "s2", student),
      () => master.resetPassword("s1", "s2", "rahasia123"),
      () => master.deactivateStudent("s1", "s2"),
      () => master.deleteStudent("s1", "s2"),
      () => admin.deleteItem("s1", item),
    ]) {
      await denied(action(), "Akses ditolak");
    }
  });

  it("kategori dan kelas yang masih dipakai tidak bisa dihapus", async () => {
    await master.saveCategory("admin", 0, "Seni");
    await denied(master.saveCategory("admin", 0, "  "), "Nama kategori wajib diisi");
    await denied(master.deleteCategory("admin", alat), "Kategori masih dipakai barang");
    await master.deleteCategory("admin", buku);
    expect((await db.category.findMany({ orderBy: { name: "asc" } })).map((c) => c.name)).toEqual(["Alat", "Seni"]);

    await denied(master.deleteClass("admin", "5A"), "Kelas masih dipakai murid");
    await master.deleteClass("admin", "6B");
    await master.saveClass("admin", "", "1A");
    expect((await db.class.findMany({ orderBy: { name: "asc" } })).map((c) => c.name)).toEqual(["1A", "5A"]);
  });

  it("ganti nama kelas ikut mengubah kelas murid", async () => {
    await master.saveClass("admin", "5A", "5 Mawar");
    expect((await db.user.findUniqueOrThrow({ where: { id: "s1" } })).kelas).toBe("5 Mawar");
  });

  it("murid buatan admin langsung disetujui dan bisa masuk; kata sandi bisa direset", async () => {
    await master.createStudent("admin", student);
    const row = await db.user.findUniqueOrThrow({ where: { email: "murid@test.id" } });
    expect(row).toMatchObject({ role: "siswa", approved: true, nisn: "N50", kelas: "6B" });
    const login = (password: string) => auth.api.signInEmail({ body: { email: row.email, password } });
    await expect(login("rahasia123")).resolves.toBeTruthy();

    await denied(master.resetPassword("admin", row.id, "pendek"), "Kata sandi minimal 8 karakter");
    await master.resetPassword("admin", row.id, "gantibaru1");
    expect(await db.session.count({ where: { userId: row.id } })).toBe(0);
    await expect(login("rahasia123")).rejects.toThrow();
    await expect(login("gantibaru1")).resolves.toBeTruthy();

    await master.updateStudent("admin", row.id, { ...student, name: "Nama Baru", nisn: "", kelas: "5A" });
    expect(await db.user.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({
      name: "Nama Baru", nisn: null, kelas: "5A",
    });
  });

  it("akun admin tidak bisa diubah atau dihapus lewat master siswa", async () => {
    await denied(master.deleteStudent("admin", "admin"), "Murid tidak ditemukan");
    await denied(master.resetPassword("admin", "admin", "gantibaru1"), "Murid tidak ditemukan");
  });

  it("barang dan murid yang punya riwayat pinjam tidak bisa dihapus", async () => {
    await loans.requestLoan("s1", item);
    await denied(admin.deleteItem("admin", item), "Barang punya riwayat pinjam. Sembunyikan saja dari katalog");
    await denied(master.deleteStudent("admin", "s1"), "Murid punya riwayat pinjam. Nonaktifkan saja");
    await master.deleteStudent("admin", "s2");
    const spare = await db.item.create({ data: { code: "BK", name: "Atlas", categoryId: buku } });
    await admin.deleteItem("admin", spare.id);
    expect(await db.user.count({ where: { id: "s2" } })).toBe(0);
    expect(await db.item.count()).toBe(1);
  });
});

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
