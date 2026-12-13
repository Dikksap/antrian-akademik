import { randomUUID } from "node:crypto";
import { Role } from "../../generated/prisma/client";
import { db } from "../db";
import { QueueError, assertRole, transaction } from "./common";

/** Kolom yang boleh diubah pemilik akun dibatasi di sini. */
export async function saveProfile(
  userId: string,
  data: { name: string; phone: string | null; notifyWhatsapp: boolean; notifyTelegram: boolean },
) {
  const { name, phone, notifyWhatsapp, notifyTelegram } = data;
  await db.user.update({ where: { id: userId }, data: { name, phone, notifyWhatsapp, notifyTelegram } });
}

export function createTelegramLinkToken(userId: string) {
  const token = randomUUID().replaceAll("-", "");
  return transaction(async (tx) => {
    await tx.telegramLinkToken.deleteMany({ where: { userId } });
    await tx.telegramLinkToken.create({
      data: { token, userId, expiresAt: new Date(Date.now() + 10 * 60_000) },
    });
    return token;
  });
}

/** Sekali pakai. `false` bila token tidak berlaku. */
export function linkTelegram(token: string, chatId: number) {
  return transaction(async (tx) => {
    const [used] = await tx.$queryRaw<{ user_id: string }[]>`
      DELETE FROM antrian.telegram_link_tokens
      WHERE token = ${token} AND expires_at > now()
      RETURNING user_id`;
    if (!used) return false;
    await tx.user.updateMany({ where: { telegramChatId: chatId }, data: { telegramChatId: null } });
    await tx.user.update({
      where: { id: used.user_id },
      data: { telegramChatId: chatId, notifyTelegram: true },
    });
    return true;
  });
}

export async function unlinkTelegram(userId: string) {
  await db.user.update({ where: { id: userId }, data: { telegramChatId: null } });
}

export async function setUserRole(adminId: string, nimOrEmail: string, role: string) {
  await assertRole(db, adminId, "admin");
  if (!Object.hasOwn(Role, role)) throw new QueueError("Peran tidak valid");
  const user = await db.user.findFirst({
    where: { OR: [{ nim: nimOrEmail }, { email: nimOrEmail.toLowerCase() }] },
    select: { id: true },
  });
  if (!user) throw new QueueError("Pengguna tidak ditemukan");
  if (user.id === adminId) throw new QueueError("Tidak dapat mengubah peran sendiri");
  await db.user.update({ where: { id: user.id }, data: { role: role as Role } });
}
