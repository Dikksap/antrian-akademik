import type { LoanStatus } from "../../generated/prisma/client";
import { db } from "../db";
import type { ReportRow } from "../report";
import { AppError, addDays, assertRole, dateValue, dayText, todayWib, transaction, type Tx } from "./common";
import { enqueueNotification } from "./notify";

const ACTIVE: LoanStatus[] = ["waiting", "ready", "borrowed"];
/** Unit yang tidak tersedia: sedang dipinjam atau disisihkan untuk diambil. */
const HELD: LoanStatus[] = ["ready", "borrowed"];

/** Serialisasi semua perubahan stok dan antrian satu barang sampai transaksi selesai. */
export const lockItem = (tx: Tx, itemId: number) => tx.$executeRaw`SELECT pg_advisory_xact_lock(1, ${itemId}::int)`;

/** Memberikan unit yang bebas kepada antrian terdepan. Panggil sesudah `lockItem`. */
export async function promote(tx: Tx, itemId: number) {
  const item = await tx.item.findUniqueOrThrow({ where: { id: itemId } });
  if (!item.isActive) return;
  const free = item.stock - (await tx.loan.count({ where: { itemId, status: { in: HELD } } }));
  if (free <= 0) return;
  const front = await tx.loan.findMany({
    where: { itemId, status: "waiting" },
    orderBy: { seq: "asc" },
    take: free,
    select: { id: true },
  });
  for (const { id } of front) {
    await tx.loan.update({ where: { id }, data: { status: "ready", readyAt: new Date() } });
    await enqueueNotification(tx, id, "ready");
  }
}

/** Mengunci barang milik pinjaman, lalu membaca ulang pinjamannya. */
async function lockLoan(tx: Tx, loanId: string) {
  const found = await tx.loan.findUnique({ where: { id: loanId }, select: { itemId: true } });
  if (!found) throw new AppError("Pinjaman tidak ditemukan");
  await lockItem(tx, found.itemId);
  return tx.loan.findUniqueOrThrow({ where: { id: loanId }, include: { item: true } });
}

// ───────────── Siswa ─────────────

export function requestLoan(userId: string, itemId: number) {
  return transaction(async (tx) => {
    if (!Number.isInteger(itemId)) throw new AppError("Barang tidak tersedia");
    await lockItem(tx, itemId);
    const user = await tx.user.findUnique({ where: { id: userId }, select: { approved: true } });
    if (!user?.approved) throw new AppError("Akun Anda belum disetujui admin");
    const item = await tx.item.findFirst({ where: { id: itemId, isActive: true } });
    if (!item) throw new AppError("Barang tidak tersedia");
    if (await tx.loan.findFirst({ where: { itemId, userId, status: { in: ACTIVE } } })) {
      throw new AppError("Anda sudah meminjam atau mengantri barang ini");
    }
    const loan = await tx.loan.create({ data: { itemId, userId } });
    await promote(tx, itemId);
    const current = await tx.loan.findUniqueOrThrow({ where: { id: loan.id } });
    if (current.status === "waiting") await enqueueNotification(tx, loan.id, "queued");
    return current;
  });
}

export function cancelLoan(userId: string, loanId: string) {
  return transaction(async (tx) => {
    const loan = await lockLoan(tx, loanId);
    if (loan.userId !== userId || (loan.status !== "waiting" && loan.status !== "ready")) {
      throw new AppError("Pinjaman tidak dapat dibatalkan");
    }
    await tx.loan.update({ where: { id: loan.id }, data: { status: "cancelled", cancelledAt: new Date() } });
    await promote(tx, loan.itemId);
  });
}

export type CatalogItem = {
  id: number; code: string; name: string; category: string; description: string;
  stock: number; available: number; queue: number; photoPath: string | null;
  borrowers: { name: string; kelas: string | null; dueDate: string; overdue: boolean }[];
  mine: { loanId: string; status: LoanStatus; position: number | null; dueDate: string | null } | null;
};

/** Katalog untuk pengguna yang sudah masuk, termasuk siapa yang sedang meminjam. */
export async function catalog(userId: string): Promise<CatalogItem[]> {
  const today = todayWib();
  const items = await db.item.findMany({
    where: { isActive: true },
    orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    include: {
      category: true,
      loans: {
        where: { status: { in: ACTIVE } },
        orderBy: { seq: "asc" },
        include: { user: { select: { name: true, kelas: true } } },
      },
    },
  });
  return items.map(({ id, code, name, category, description, stock, photoPath, loans }) => {
    const waiting = loans.filter((l) => l.status === "waiting");
    const own = loans.find((l) => l.userId === userId);
    return {
      id, code, name, category: category.name, description, stock, photoPath,
      available: Math.max(0, stock - loans.filter((l) => HELD.includes(l.status)).length),
      queue: waiting.length,
      borrowers: loans
        .filter((l) => l.status === "borrowed")
        .map((l) => {
          const dueDate = dayText(l.dueDate!);
          return { name: l.user.name, kelas: l.user.kelas, dueDate, overdue: dueDate < today };
        })
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      mine: own
        ? {
            loanId: own.id,
            status: own.status,
            position: own.status === "waiting" ? waiting.indexOf(own) + 1 : null,
            dueDate: own.dueDate ? dayText(own.dueDate) : null,
          }
        : null,
    };
  });
}

export type MyLoan = {
  id: string; item_name: string; category: string; status: LoanStatus;
  due_date: string | null; overdue: boolean; position: number | null; returned_date: string | null;
};

/** Hanya pinjaman milik `userId`: semua yang aktif, lalu riwayat terbaru. */
export function myLoans(userId: string) {
  const today = todayWib();
  return db.$queryRaw<MyLoan[]>`
    SELECT l.id, i.name AS item_name, c.name AS category, l.status::text AS status,
           l.due_date::text AS due_date,
           coalesce(l.status = 'borrowed' AND l.due_date < ${today}::date, false) AS overdue,
           CASE WHEN l.status = 'waiting' THEN (
             SELECT count(*)::int FROM antrian.loans w
             WHERE w.item_id = l.item_id AND w.status = 'waiting' AND w.seq <= l.seq) END AS position,
           (l.returned_at AT TIME ZONE 'Asia/Jakarta')::date::text AS returned_date
    FROM antrian.loans l
    JOIN antrian.items i ON i.id = l.item_id
    JOIN antrian.categories c ON c.id = i.category_id
    WHERE l.user_id = ${userId}
    ORDER BY (l.status IN ('waiting', 'ready', 'borrowed')) DESC, l.seq DESC
    LIMIT 30`;
}

// ───────────── Admin ─────────────

export type OfficerLoan = {
  id: string; item_name: string; item_code: string; loan_days: number;
  name: string; kelas: string | null; nisn: string | null;
  due_date: string | null; overdue: boolean;
};

export type OfficerBoard = { ready: OfficerLoan[]; borrowed: OfficerLoan[]; waiting: OfficerLoan[] };

export async function officerBoard(staffId: string): Promise<OfficerBoard> {
  await assertRole(db, staffId, "admin");
  const today = todayWib();
  const rows = await db.loan.findMany({
    where: { status: { in: ACTIVE } },
    orderBy: [{ dueDate: "asc" }, { seq: "asc" }],
    include: { item: true, user: { select: { name: true, kelas: true, nisn: true } } },
  });
  const pick = (status: LoanStatus): OfficerLoan[] =>
    rows
      .filter((l) => l.status === status)
      .map(({ id, item, user, dueDate }) => {
        const due = dueDate ? dayText(dueDate) : null;
        return {
          id, item_name: item.name, item_code: item.code, loan_days: item.loanDays,
          ...user, due_date: due, overdue: due !== null && due < today,
        };
      });
  return { ready: pick("ready"), borrowed: pick("borrowed"), waiting: pick("waiting") };
}

/** Barang diterima murid. Tanpa `due`, tanggal kembali mengikuti lama pinjam barang. */
export function handOver(staffId: string, loanId: string, due?: string) {
  return transaction(async (tx) => {
    await assertRole(tx, staffId, "admin");
    const loan = await lockLoan(tx, loanId);
    if (loan.status !== "ready") throw new AppError("Pinjaman ini tidak sedang menunggu diambil");

    const today = todayWib();
    const day = due || addDays(today, loan.item.loanDays);
    // Perbandingan bolak-balik menolak tanggal mustahil (31 Februari).
    const valid =
      /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= today && day <= addDays(today, 365) && addDays(day, 0) === day;
    if (!valid) throw new AppError("Tanggal kembali tidak valid");

    await tx.loan.update({
      where: { id: loan.id },
      data: { status: "borrowed", borrowedAt: new Date(), dueDate: dateValue(day), handedOverBy: staffId },
    });
    await enqueueNotification(tx, loan.id, "borrowed");
  });
}

export function receiveBack(staffId: string, loanId: string) {
  return transaction(async (tx) => {
    await assertRole(tx, staffId, "admin");
    const loan = await lockLoan(tx, loanId);
    if (loan.status !== "borrowed") throw new AppError("Barang ini tidak sedang dipinjam");
    await tx.loan.update({
      where: { id: loan.id },
      data: { status: "returned", returnedAt: new Date(), receivedBy: staffId },
    });
    await enqueueNotification(tx, loan.id, "returned");
    await promote(tx, loan.itemId);
  });
}

/** Riwayat menurut tanggal permintaan (WIB). */
export async function reportLoans(staffId: string, from: string, to: string): Promise<ReportRow[]> {
  await assertRole(db, staffId, "admin");
  const today = todayWib();
  return db.$queryRaw<ReportRow[]>`
    SELECT (l.requested_at AT TIME ZONE 'Asia/Jakarta')::date::text AS requested_date,
           i.code AS item_code, i.name AS item_name, c.name AS category,
           u.name AS borrower, u.nisn, u.kelas, l.status::text AS status,
           (l.borrowed_at AT TIME ZONE 'Asia/Jakarta')::date::text AS borrowed_date,
           l.due_date::text AS due_date,
           (l.returned_at AT TIME ZONE 'Asia/Jakarta')::date::text AS returned_date,
           CASE WHEN l.borrowed_at IS NOT NULL THEN greatest(0,
             coalesce((l.returned_at AT TIME ZONE 'Asia/Jakarta')::date, ${today}::date) - l.due_date) END AS days_late
    FROM antrian.loans l
    JOIN antrian.items i ON i.id = l.item_id
    JOIN antrian.categories c ON c.id = i.category_id
    JOIN antrian."user" u ON u.id = l.user_id
    WHERE (l.requested_at AT TIME ZONE 'Asia/Jakarta')::date BETWEEN ${from}::date AND ${to}::date
    ORDER BY l.seq`;
}
