import type { Prisma, Role } from "../../generated/prisma/client";
import { db } from "../db";

export type Tx = Prisma.TransactionClient;

/** Galat yang pesannya boleh ditampilkan kepada pengguna. */
export class AppError extends Error {}

export function userMessage(e: unknown): string {
  if (e instanceof AppError) return e.message;
  if ((e as { code?: unknown } | null)?.code === "P2002") {
    return "Data bentrok dengan yang sudah ada. Periksa isian lalu coba lagi.";
  }
  console.error("Aksi gagal:", e);
  return "Terjadi kesalahan. Periksa isian lalu coba lagi.";
}

/** Transaksi dengan batas waktu longgar: permintaan pinjam saat ramai mengantre pada kunci. */
export const transaction = <T>(fn: (tx: Tx) => Promise<T>) =>
  db.$transaction(fn, { maxWait: 15_000, timeout: 15_000 });

/**
 * Pengganti RLS: peran selalu dibaca ulang dari database, tidak dipercaya dari pemanggil.
 */
export async function assertRole(client: Tx, userId: string, ...roles: Role[]) {
  const user = await client.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || !roles.includes(user.role)) throw new AppError("Akses ditolak");
}

/** Tanggal hari ini di WIB, "YYYY-MM-DD". */
export const todayWib = (at = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(at);
/** Nilai untuk kolom `date`. */
export const dateValue = (day: string) => new Date(`${day}T00:00:00Z`);
/** Kolom `date` sebagai "YYYY-MM-DD". */
export const dayText = (value: Date) => value.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => dayText(new Date(dateValue(day).getTime() + n * 86_400_000));
