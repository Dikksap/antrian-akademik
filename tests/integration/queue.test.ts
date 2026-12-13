import { hash } from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { auth } from "../../src/lib/auth";
import { db } from "../../src/lib/db";
import * as accounts from "../../src/lib/queue/accounts";
import * as admin from "../../src/lib/queue/admin";
import { QueueError } from "../../src/lib/queue/common";
import { claimNotifications } from "../../src/lib/queue/outbox";
import * as queue from "../../src/lib/queue/tickets";

let svc: number;
let loket: number[];
const students = ["m1", "m2", "m3", "m4", "m5"];

const byCode = async (code: string) => (await db.ticket.findFirstOrThrow({ where: { code } })).id;
const denied = (p: Promise<unknown>, message: string) =>
  expect(p).rejects.toThrow(new QueueError(message));

beforeAll(async () => {
  // Menolak berjalan di database selain milik run.sh: tabel akan dikosongkan.
  if (!process.env.DATABASE_URL?.includes("127.0.0.1")) throw new Error("Jalankan lewat npm run test:db");
});

beforeEach(async () => {
  await db.$executeRawUnsafe(
    `TRUNCATE antrian."user", antrian.services, antrian.counters, antrian.settings, antrian.tickets,
     antrian.notifications, antrian.telegram_link_tokens RESTART IDENTITY CASCADE`,
  );
  await db.setting.create({ data: { id: 1, nearThreshold: 2 } });
  svc = (await db.service.create({ data: { code: "A", name: "Surat", avgMinutes: 10 } })).id;
  loket = [];
  for (const name of ["Loket 1", "Loket 2"]) loket.push((await db.counter.create({ data: { name } })).id);
  await db.user.createMany({
    data: [...students, "petugas", "admin"].map((id, i) => ({
      id,
      name: `User ${id}`,
      email: `${id}@test.id`,
      nim: `N${i}`,
      phone: `6281200000${i}`,
      notifyWhatsapp: true,
      role: id === "petugas" || id === "admin" ? id : "mahasiswa",
    })),
  });
});

afterAll(() => db.$disconnect());

const takeAll = async () => {
  for (const s of students) await queue.takeTicket(s, svc);
};

describe("mahasiswa", () => {
  it("nomor berurutan, posisi dan estimasi", async () => {
    await takeAll();
    const [mine] = await queue.myTickets("m5");
    expect(mine).toMatchObject({ code: "A-005", ahead: 4, estimate_minutes: 40 });
    expect(await queue.myTickets("m5")).toHaveLength(1);
  });

  it("menolak tiket aktif ganda, kuota habis, dan di luar jam", async () => {
    await queue.takeTicket("m1", svc);
    await denied(queue.takeTicket("m1", svc), "Anda masih memiliki antrian aktif pada layanan ini");
    await db.service.update({ where: { id: svc }, data: { dailyQuota: 1 } });
    await denied(queue.takeTicket("m2", svc), "Kuota layanan hari ini sudah habis");
    await admin.saveQueueSettings("admin", { nearThreshold: 2, openTime: "00:00", closeTime: "00:00" });
    await denied(queue.takeTicket("m2", svc), "Di luar jam layanan");
  });

  it("hanya dapat membatalkan tiket sendiri", async () => {
    await queue.takeTicket("m1", svc);
    const id = await byCode("A-001");
    await denied(queue.cancelTicket("m2", id), "Antrian tidak dapat dibatalkan");
    await queue.cancelTicket("m1", id);
    expect((await queue.myTickets("m1"))[0].status).toBe("cancelled");
  });

  it("30 pengambilan bersamaan: nomor unik dan berurutan", async () => {
    const ids = Array.from({ length: 30 }, (_, i) => `c${i}`);
    await db.user.createMany({ data: ids.map((id) => ({ id, name: id, email: `${id}@t.id` })) });
    await Promise.all(ids.map((id) => queue.takeTicket(id, svc)));
    const seq = (await db.ticket.findMany({ orderBy: { seq: "asc" } })).map((t) => t.seq);
    expect(seq).toEqual(ids.map((_, i) => i + 1));
  });
});

describe("petugas", () => {
  it("FIFO, loket sibuk, dan perubahan status", async () => {
    await takeAll();
    expect((await queue.callNext("petugas", loket[0], svc)).code).toBe("A-001");
    await denied(queue.callNext("petugas", loket[0], svc), "Selesaikan antrian di loket ini terlebih dahulu");
    expect((await queue.callNext("petugas", loket[1], svc)).code).toBe("A-002");

    const first = await byCode("A-001");
    await queue.updateTicket("petugas", first, "recall");
    await queue.updateTicket("petugas", first, "recall");
    await denied(queue.updateTicket("petugas", first, "recall"), "Batas pemanggilan 3 kali sudah tercapai");
    await queue.updateTicket("petugas", first, "start");
    await denied(queue.updateTicket("petugas", first, "skip"), "Perubahan status tidak valid");
    await queue.updateTicket("petugas", first, "finish");
    await queue.updateTicket("petugas", await byCode("A-002"), "skip");

    const report = await queue.reportTickets("petugas", "2000-01-01", "2999-01-01");
    expect(report).toHaveLength(5);
    expect(report[0]).toMatchObject({ code: "A-001", status: "done" });
    expect(report[0].wait_minutes).toBeGreaterThanOrEqual(0);
    expect(report[0].wait_minutes).toBeLessThan(1);
    expect(Math.abs(Date.parse(report[0].created_at) - Date.now())).toBeLessThan(60_000);
  });

  it("panggilan bersamaan tidak mengambil tiket yang sama", async () => {
    await takeAll();
    const called = await Promise.all(loket.map((c) => queue.callNext("petugas", c, svc)));
    expect(new Set(called.map((t) => t.id)).size).toBe(2);
  });

  it("panel petugas: tiket loket dan daftar tunggu, khusus staf", async () => {
    await takeAll();
    await queue.callNext("petugas", loket[0], svc);
    const panel = await queue.officerQueue("petugas", loket[0], svc);
    expect(panel.current).toMatchObject({ code: "A-001", status: "called", callCount: 1, name: "User m1" });
    expect(panel.waiting.map((t) => t.code)).toEqual(["A-002", "A-003", "A-004", "A-005"]);
    expect(Object.keys(panel.waiting[0]).sort()).toEqual(["callCount", "code", "id", "name", "nim", "status"]);
    expect((await queue.officerQueue("admin", loket[1], svc)).current).toBeNull();
    await denied(queue.officerQueue("m1", loket[0], svc), "Akses ditolak");
  });

  it("papan publik tanpa data pribadi", async () => {
    await takeAll();
    await queue.callNext("petugas", loket[0], svc);
    expect(await queue.publicBoard()).toEqual([
      { service_id: svc, service_name: "Surat", waiting: 4, current_code: "A-001", counter_name: "Loket 1" },
    ]);
  });
});

describe("hak akses", () => {
  it("mahasiswa ditolak dari aksi staf dan admin", async () => {
    await queue.takeTicket("m1", svc);
    const id = await byCode("A-001");
    await denied(queue.callNext("m1", loket[0], svc), "Akses ditolak");
    await denied(queue.updateTicket("m1", id, "skip"), "Akses ditolak");
    await denied(queue.reportTickets("m1", "2000-01-01", "2999-01-01"), "Akses ditolak");
    await denied(admin.saveCounter("m1", 0, { name: "X", isActive: true }), "Akses ditolak");
    await denied(admin.saveCounter("petugas", 0, { name: "X", isActive: true }), "Akses ditolak");
    await denied(accounts.setUserRole("m1", "m1@test.id", "admin"), "Akses ditolak");
  });

  it("admin mengubah peran orang lain, bukan diri sendiri", async () => {
    await accounts.setUserRole("admin", "M1@Test.id", "petugas");
    expect((await db.user.findUniqueOrThrow({ where: { id: "m1" } })).role).toBe("petugas");
    await denied(accounts.setUserRole("admin", "admin@test.id", "mahasiswa"), "Tidak dapat mengubah peran sendiri");
  });

  it("pendaftaran tidak dapat memilih peran; kata sandi di-hash", async () => {
    const body = {
      email: "baru@test.id", password: "kata-sandi-panjang", name: "Baru", nim: "999",
      phone: "628120000999", notifyWhatsapp: true, role: "admin",
    };
    await auth.api.signUpEmail({ body }).catch(() => null);
    const user = await db.user.findUnique({ where: { email: body.email }, include: { accounts: true } });
    expect(user?.role ?? "mahasiswa").toBe("mahasiswa");

    // Tanpa percobaan menyisipkan peran, pendaftaran berhasil dan dapat dipakai masuk.
    const { role: _, ...clean } = { ...body, email: "dua@test.id", nim: "998" };
    await auth.api.signUpEmail({ body: clean });
    const two = await db.user.findUniqueOrThrow({ where: { email: clean.email }, include: { accounts: true } });
    expect(two).toMatchObject({ role: "mahasiswa", nim: "998", notifyWhatsapp: true });
    expect(two.accounts[0].password).not.toContain(body.password);
    await expect(auth.api.signInEmail({ body: { email: clean.email, password: body.password } })).resolves.toBeTruthy();
    await expect(auth.api.signInEmail({ body: { email: clean.email, password: "salah-sekali" } })).rejects.toThrow();

    // NIM ganda ditolak tanpa meninggalkan akun setengah jadi.
    await expect(auth.api.signUpEmail({ body: { ...clean, email: "tiga@test.id" } })).rejects.toThrow();
    expect(await db.user.findUnique({ where: { email: "tiga@test.id" } })).toBeNull();
  });
});

describe("akun pindahan", () => {
  it("hash bcrypt dari Supabase tetap dapat dipakai masuk", async () => {
    await db.account.create({
      data: {
        id: "a1", accountId: "m1", providerId: "credential", userId: "m1",
        password: await hash("sandi-lama-123", 10),
      },
    });
    const signIn = (password: string) => auth.api.signInEmail({ body: { email: "m1@test.id", password } });
    await expect(signIn("sandi-lama-123")).resolves.toBeTruthy();
    await expect(signIn("sandi-salah-123")).rejects.toThrow();
  });
});

describe("notifikasi", () => {
  it("token Telegram sekali pakai dan punya masa berlaku", async () => {
    const token = await accounts.createTelegramLinkToken("m1");
    expect(token).toMatch(/^[a-f0-9]{32}$/);
    expect(await accounts.linkTelegram(token, 555)).toBe(true);
    expect(await accounts.linkTelegram(token, 556)).toBe(false);
    const old = await accounts.createTelegramLinkToken("m2");
    await db.telegramLinkToken.update({ where: { token: old }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await accounts.linkTelegram(old, 557)).toBe(false);
  });

  it("outbox: isi, sekali 'near', dan tidak diklaim dua kali", async () => {
    await takeAll();
    await queue.callNext("petugas", loket[0], svc);
    await queue.updateTicket("petugas", await byCode("A-001"), "recall");

    const count = (code: string, event: string) =>
      db.notification.count({ where: { event, ticket: { code } } });
    expect(await db.notification.count({ where: { event: "created" } })).toBe(5);
    expect(await count("A-001", "called")).toBe(2);
    expect(await count("A-002", "near")).toBe(0); // sudah di depan saat mengambil nomor
    expect(await count("A-003", "near")).toBe(1); // baru masuk 2 terdepan setelah panggilan

    const claimed = await claimNotifications(100);
    expect(claimed).toHaveLength(8);
    expect(claimed[0].payload).toMatchObject({ code: "A-001", service: "Surat" });
    expect(await claimNotifications(100)).toHaveLength(0);
  });

  it("pesan basi tidak dikirim", async () => {
    await queue.takeTicket("m1", svc);
    await db.notification.updateMany({ data: { createdAt: new Date(Date.now() - 31 * 60_000) } });
    expect(await claimNotifications(10)).toHaveLength(0);
    expect((await db.notification.findFirstOrThrow()).status).toBe("expired");
  });
});
