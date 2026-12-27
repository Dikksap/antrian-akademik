import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { db } from "../db";
import { AppError, assertRole, transaction, type Tx } from "./common";
import { lockItem, promote } from "./loans";

// ───────────── Kategori & kelas ─────────────

/** `id` 0 = kategori baru. */
export async function saveCategory(adminId: string, id: number, name: string) {
  await assertRole(db, adminId, "admin");
  const value = name.trim();
  if (!value) throw new AppError("Nama kategori wajib diisi");
  if (id) await db.category.update({ where: { id }, data: { name: value } });
  else await db.category.create({ data: { name: value } });
}

export async function deleteCategory(adminId: string, id: number) {
  await assertRole(db, adminId, "admin");
  if (await db.item.count({ where: { categoryId: id } })) throw new AppError("Kategori masih dipakai barang");
  await db.category.delete({ where: { id } });
}

/** `current` kosong = kelas baru. Ganti nama ikut mengubah kelas murid (ON UPDATE CASCADE). */
export async function saveClass(adminId: string, current: string, name: string) {
  await assertRole(db, adminId, "admin");
  const value = name.trim();
  if (!value || value.length > 10) throw new AppError("Nama kelas wajib diisi, paling banyak 10 huruf");
  if (current) await db.class.update({ where: { name: current }, data: { name: value } });
  else await db.class.create({ data: { name: value } });
}

export async function deleteClass(adminId: string, name: string) {
  await assertRole(db, adminId, "admin");
  if (await db.user.count({ where: { kelas: name } })) throw new AppError("Kelas masih dipakai murid");
  await db.class.delete({ where: { name } });
}

// ───────────── Siswa ─────────────

export type StudentInput = { name: string; email: string; nisn: string; kelas: string; phone: string | null };

const studentData = ({ name, email, nisn, kelas, phone }: StudentInput) => {
  if (!name.trim() || !email.includes("@")) throw new AppError("Nama dan email wajib diisi");
  return {
    name: name.trim(), email: email.trim().toLowerCase(),
    nisn: nisn.trim() || null, kelas: kelas || null, phone,
  };
};

const passwordHash = (password: string) => {
  if (password.length < 8) throw new AppError("Kata sandi minimal 8 karakter");
  return hashPassword(password);
};

/** Aksi di bagian ini hanya berlaku untuk akun siswa, tidak pernah untuk sesama admin. */
async function findStudent(client: Tx, adminId: string, id: string) {
  await assertRole(client, adminId, "admin");
  const student = await client.user.findFirst({ where: { id, role: "siswa" } });
  if (!student) throw new AppError("Murid tidak ditemukan");
  return student;
}

/**
 * Akun buatan admin langsung disetujui. Ditulis langsung ke database, bukan lewat `signUpEmail`,
 * karena cookie sesi murid baru akan menggantikan sesi admin.
 */
export async function createStudent(adminId: string, input: StudentInput & { password: string }) {
  await assertRole(db, adminId, "admin");
  const id = randomUUID();
  const data = studentData(input);
  const password = await passwordHash(input.password);
  await db.user.create({
    data: {
      id, ...data, approved: true, notifyWhatsapp: data.phone !== null,
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password } },
    },
  });
}

export async function updateStudent(adminId: string, id: string, input: StudentInput) {
  await findStudent(db, adminId, id);
  await db.user.update({ where: { id }, data: studentData(input) });
}

export async function approveStudent(adminId: string, id: string) {
  await findStudent(db, adminId, id);
  await db.user.update({ where: { id }, data: { approved: true } });
}

/** Mencabut persetujuan: sesi ditutup, antrian dan jatah dibatalkan. Pinjaman di tangan tetap tercatat. */
export async function deactivateStudent(adminId: string, id: string) {
  await transaction(async (tx) => {
    await findStudent(tx, adminId, id);
    await tx.user.update({ where: { id }, data: { approved: false } });
    await tx.session.deleteMany({ where: { userId: id } });
    const open = await tx.loan.findMany({
      where: { userId: id, status: { in: ["waiting", "ready"] } },
      orderBy: { itemId: "asc" }, // urutan kunci tetap agar tidak saling tunggu
    });
    for (const loan of open) {
      await lockItem(tx, loan.itemId);
      await tx.loan.updateMany({
        where: { id: loan.id, status: { in: ["waiting", "ready"] } },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      await promote(tx, loan.itemId);
    }
  });
}

export async function resetPassword(adminId: string, id: string, password: string) {
  await findStudent(db, adminId, id);
  const hash = await passwordHash(password);
  await transaction(async (tx) => {
    const { count } = await tx.account.updateMany({
      where: { userId: id, providerId: "credential" },
      data: { password: hash },
    });
    if (!count) {
      await tx.account.create({
        data: { id: randomUUID(), accountId: id, userId: id, providerId: "credential", password: hash },
      });
    }
    await tx.session.deleteMany({ where: { userId: id } });
  });
}

export async function deleteStudent(adminId: string, id: string) {
  await transaction(async (tx) => {
    await findStudent(tx, adminId, id);
    if (await tx.loan.count({ where: { userId: id } })) {
      throw new AppError("Murid punya riwayat pinjam. Nonaktifkan saja");
    }
    await tx.user.delete({ where: { id } });
  });
}
