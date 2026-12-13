import type { Prisma, Role } from "../../generated/prisma/client";
import { db } from "../db";

export type Tx = Prisma.TransactionClient;

/** Galat yang pesannya boleh ditampilkan kepada pengguna. */
export class QueueError extends Error {}

export function userMessage(e: unknown): string {
  if (e instanceof QueueError) return e.message;
  if ((e as { code?: unknown } | null)?.code === "P2002") {
    return "Data bentrok dengan yang sudah ada. Periksa isian lalu coba lagi.";
  }
  console.error("Aksi gagal:", e);
  return "Terjadi kesalahan. Periksa isian lalu coba lagi.";
}

/** Transaksi dengan batas waktu longgar: pengambilan nomor saat ramai mengantre pada kunci. */
export const transaction = <T>(fn: (tx: Tx) => Promise<T>) =>
  db.$transaction(fn, { maxWait: 15_000, timeout: 15_000 });

/**
 * Pengganti RLS: peran selalu dibaca ulang dari database, tidak dipercaya dari pemanggil.
 */
export async function assertRole(client: Tx, userId: string, ...roles: Role[]) {
  const user = await client.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || !roles.includes(user.role)) throw new QueueError("Akses ditolak");
}

const wib = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", ...options }).format(new Date());

/** Tanggal hari ini di WIB, "YYYY-MM-DD". */
export const todayWib = () => wib({});
/** Jam sekarang di WIB, "HH:MM:SS". */
export const timeWib = () => wib({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
/** Nilai untuk kolom `date`. */
export const dateValue = (day: string) => new Date(`${day}T00:00:00Z`);
/** Nilai kolom `time` sebagai "HH:MM:SS". */
export const timeText = (value: Date) => value.toISOString().slice(11, 19);
